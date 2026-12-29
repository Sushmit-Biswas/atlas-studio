// Vertical clips from EP 05. With the dev server running:  node scripts/export-shorts.mjs [hook|climb|jeddah]
import ffmpeg from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const local = path.join(root, 'tools', 'ms-playwright');
if (fs.existsSync(local)) process.env.PLAYWRIGHT_BROWSERS_PATH = local;
const { chromium } = await import('playwright');
const out = path.join(root, 'output');
fs.mkdirSync(out, { recursive: true });
const fps = 30;
const clips = process.argv[2] ? [process.argv[2]] : ['hook', 'climb', 'jeddah'];

/** Original ₹0 score: drone chord, steady pulse, soft fade. */
function writeScore(file, seconds) {
  const rate = 44100;
  const n = Math.ceil(seconds * rate);
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF'); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const pad = [55, 82.41, 130.81].reduce((s, f) => s + Math.sin(2 * Math.PI * f * t), 0) * 0.1;
    const pulse = Math.exp(-(t % 0.5) * 10) * Math.sin(2 * Math.PI * 110 * t) * 0.18;
    const fade = Math.min(1, t * 2, seconds - t);
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, (pad + pulse) * fade)) * 32767), 44 + i * 2);
  }
  fs.writeFileSync(file, b);
}

const browser = await chromium.launch();
try {
  for (const id of clips) {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${process.env.ATLAS_URL ?? 'http://localhost:5173'}/?short=${id}&capture=1`);
    await page.waitForFunction('window.__ATLAS_READY__ === true', null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    const duration = await page.evaluate(() => window.__ATLAS_DURATION__);
    const audio = path.join(out, `short-${id}.wav`);
    writeScore(audio, duration);
    const file = path.join(out, `short-${id}.mp4`);
    const ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-i', audio,
      '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-t', String(duration), '-movflags', '+faststart', file],
      { stdio: ['pipe', 'ignore', 'ignore'] });
    for (let f = 0; f < duration * fps; f++) {
      await page.evaluate(async (t) => {
        await window.__ATLAS_SEEK__(t);
        await Promise.all([...document.images].map((i) => i.decode()));
      }, f / fps);
      const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
      if (!ff.stdin.write(jpg)) await once(ff.stdin, 'drain');
    }
    ff.stdin.end();
    const [code] = await once(ff, 'close');
    fs.rmSync(audio);
    if (code !== 0 || errors.length) throw new Error(`${id} failed: ${errors.join('; ') || code}`);
    console.log('Wrote', file);
    await page.close();
  }
} finally {
  await browser.close();
}
