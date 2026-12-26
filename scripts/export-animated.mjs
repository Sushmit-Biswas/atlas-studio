// Usage (dev server running):  node scripts/export-animated.mjs <episode-id> [--fps=30] [--from=0] [--to=end]
import ffmpeg from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const local = path.join(root, 'tools', 'ms-playwright');
if (fs.existsSync(local)) process.env.PLAYWRIGHT_BROWSERS_PATH = local;
const { chromium } = await import('playwright');

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith('--')) ?? '05-race-to-1000m';
const opt = (k, d) => {
  const raw = args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  if (raw === undefined || (k === 'to' && raw.toLowerCase() === 'end')) return d;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`Invalid --${k} value: ${raw}`);
  return value;
};
const fps = opt('fps', 30);
if (!Number.isInteger(fps) || fps < 1 || fps > 120) {
  throw new Error('--fps must be an integer from 1 to 120');
}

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
let ff;
let ffmpegResult;
let ffmpegStdinError;
let exportComplete = false;
let partialOut;

try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const pageErrors = [];
  page.on('pageerror', (error) => {
    pageErrors.push(error.message);
    console.error('PAGE', error.message);
  });
  await page.goto(`${process.env.ATLAS_URL ?? 'http://localhost:5173'}/?episode=${encodeURIComponent(id)}&capture=1`);
  await page.waitForFunction('window.__ATLAS_READY__ === true', null, { timeout: 90000 });
  await page.evaluate(() => document.fonts.ready);
  const duration = await page.evaluate(() => window.__ATLAS_DURATION__);
  const events = await page.evaluate(() => window.__ATLAS_EVENTS__);
  const mediaList = await page.evaluate(() => window.__ATLAS_MEDIA__ ?? []);
  const missingMedia = mediaList.filter((m) => !fs.existsSync(path.join(root, 'engine', 'public', m.replace(/^\/+/, ''))));
  if (missingMedia.length > 0) {
    throw new Error(`Preflight failed — missing media file(s) under engine/public/: ${missingMedia.join(', ')}`);
  }
  const from = opt('from', 0);
  const to = opt('to', duration);
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('Episode duration is invalid');
  if (from < 0 || to <= from || to > duration) {
    throw new Error(`Expected 0 <= --from < --to <= ${duration}; received ${from} to ${to}`);
  }

  const own = id.startsWith('05') ? path.join(root, 'output', 'ep05-score.wav') : '';
  const audio = own && fs.existsSync(own) ? own : path.join(root, 'output', `${id}-score.wav`);
  if (audio !== own) writeScore(audio, duration, events);

  const outBase = path.join(root, 'output', `${id}-animated${from || to < duration ? `-${from}-${to}` : ''}`);
  const out = `${outBase}.mp4`;
  partialOut = `${outBase}.partial.mp4`;
  const total = Math.round((to - from) * fps);
  const brokenImages = new Set();
  if (!ffmpeg) throw new Error('ffmpeg-static did not provide an FFmpeg executable');
  ff = spawn(ffmpeg, [
    '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-ss', String(from), '-i', audio,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-t', String(to - from), '-movflags', '+faststart', partialOut,
  ], { stdio: ['pipe', 'ignore', 'inherit'] });
  ff.stdin.on('error', (error) => {
    ffmpegStdinError = error;
  });
  ffmpegResult = new Promise((resolve) => {
    ff.once('error', (error) => resolve({ error }));
    ff.once('close', (code, signal) => resolve({ code, signal }));
  });

  for (let f = 0; f < total; f++) {
    const time = from + f / fps;
    const missing = await page.evaluate(async (t) => {
      await window.__ATLAS_SEEK__(t);
      await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
      return [...document.images]
        .filter((image) => !image.complete || image.naturalWidth === 0)
        .map((image) => image.getAttribute('src') || '(no src)');
    }, time);
    for (const src of missing) {
      if (!brokenImages.has(src)) {
        brokenImages.add(src);
        console.error(`BROKEN_IMAGE at t=${time.toFixed(1)}s: ${src}`);
      }
    }

    if (ffmpegStdinError) throw ffmpegStdinError;
    const jpg = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(jpg)) await once(ff.stdin, 'drain');
    if (f % (fps * 5) === 0) console.log(`${f}/${total} frames`);
  }

  ff.stdin.end();
  const result = await ffmpegResult;
  if ('error' in result) throw result.error;
  if (result.code !== 0) throw new Error(`ffmpeg exited with ${result.code ?? result.signal}`);
  if (ffmpegStdinError) throw ffmpegStdinError;
  if (pageErrors.length > 0) throw new Error(`Page errors during export: ${pageErrors.join('; ')}`);
  if (brokenImages.size > 0) {
    throw new Error(`Export aborted: ${brokenImages.size} broken image(s): ${[...brokenImages].join(', ')}`);
  }

  fs.renameSync(partialOut, out);
  exportComplete = true;
  console.log('Wrote', out);
} finally {
  if (ffmpegResult && !exportComplete) {
    if (ff.exitCode === null && !ff.stdin.writableEnded) ff.stdin.end();
    if (ff.exitCode === null) ff.kill();
    const result = await ffmpegResult;
    if ('error' in result) console.error('FFmpeg process error during export cleanup:', result.error.message);
    else if (result.code !== 0) console.error(`FFmpeg cleanup exited with ${result.code ?? result.signal}`);
  }
  await browser.close();
  if (!exportComplete && partialOut && fs.existsSync(partialOut)) fs.rmSync(partialOut);
}
