// Usage (dev server running):  node scripts/export-animated.mjs <episode-id> [--fps=30] [--from=0] [--to=end]
import { chromium } from 'playwright';
import ffmpeg from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const local = path.join(root, 'tools', 'ms-playwright');
if (fs.existsSync(local)) process.env.PLAYWRIGHT_BROWSERS_PATH = local;

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith('--')) ?? '05-race-to-1000m';
const opt = (k, d) => Number(args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d);
const fps = opt('fps', 30);

/** Original ₹0 score: slow drone chords, a soft pulse, and a low hit on every beat change. */
function writeScore(file, seconds, events) {
  const rate = 44100;
  const n = Math.ceil(seconds * rate);
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF'); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 4, 28); buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  const chords = [[55, 82.41, 130.81], [43.65, 65.41, 110], [65.41, 98, 164.81], [49, 73.42, 123.47]];
  let next = 0, hit = -10;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    while (next < events.length && events[next].time <= t) hit = events[next++].time;
    const c = chords[Math.floor(t / 16) % chords.length];
    const swell = Math.min(1, (t % 16) / 3, (16 - (t % 16)) / 3);
    const fade = Math.min(1, t / 2, (seconds - t) / 4);
    const pulse = Math.exp(-(t % 0.75) * 9) * Math.sin(2 * Math.PI * c[0] * 2 * t) * 0.09;
    const boom = Math.exp(-(t - hit) * 3) * Math.sin(2 * Math.PI * 48 * (t - hit)) * 0.3;
    for (let ch = 0; ch < 2; ch++) {
      const pad = c.reduce((s, f) => s + Math.sin(2 * Math.PI * f * (1 + ch * 0.003) * t), 0) * 0.08 * swell;
      const v = Math.max(-1, Math.min(1, (pad + pulse + boom) * fade));
      buf.writeInt16LE(Math.round(v * 32767), 44 + i * 4 + ch * 2);
    }
  }
  fs.writeFileSync(file, buf);
}

fs.mkdirSync(path.join(root, 'output'), { recursive: true });
const browser = await chromium.launch({
  args: process.platform === 'win32' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : [],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.error('PAGE', e.message));
await page.goto(`${process.env.ATLAS_URL ?? 'http://localhost:5173'}/?episode=${id}&capture=1`);
await page.waitForFunction('window.__ATLAS_READY__ === true', null, { timeout: 90000 });
await page.evaluate(() => document.fonts.ready);
const duration = await page.evaluate(() => window.__ATLAS_DURATION__);
const events = await page.evaluate(() => window.__ATLAS_EVENTS__);
const from = opt('from', 0);
const to = Math.min(duration, opt('to', duration));

const own = id.startsWith('05') ? path.join(root, 'output', 'ep05-score.wav') : '';
let audio = own && fs.existsSync(own) ? own : path.join(root, 'output', `${id}-score.wav`);
if (audio !== own) writeScore(audio, duration, events);

const out = path.join(root, 'output', `${id}-animated${from || to < duration ? `-${from}-${to}` : ''}.mp4`);
const ff = spawn(ffmpeg, [
  '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
  '-ss', String(from), '-i', audio,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-t', String(to - from), '-movflags', '+faststart', out,
], { stdio: ['pipe', 'ignore', 'inherit'] });

const total = Math.round((to - from) * fps);
const brokenImages = new Set();
for (let f = 0; f < total; f++) {
  const missing = await page.evaluate(async (t) => {
    await window.__ATLAS_SEEK__(t);
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    return [...document.images]
      .filter((i) => !i.complete || i.naturalWidth === 0)
      .map((i) => i.getAttribute('src') || '(no src)');
  }, from + f / fps);
  for (const src of missing) {
    if (!brokenImages.has(src)) {
      brokenImages.add(src);
      console.error(`BROKEN_IMAGE at t=${(from + f / fps).toFixed(1)}s: ${src}`);
    }
  }
  const jpg = await page.screenshot({ type: 'jpeg', quality: 95 });
  if (!ff.stdin.write(jpg)) await once(ff.stdin, 'drain');
  if (f % (fps * 5) === 0) console.log(`${f}/${total} frames`);
}
ff.stdin.end();
const [code] = await once(ff, 'close');
await browser.close();
if (brokenImages.size > 0) console.error('WARNING: broken images detected:', [...brokenImages]);
if (code !== 0) throw new Error(`ffmpeg exited with ${code}`);
console.log('Wrote', out);
