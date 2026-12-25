/**
 * Atlas Studio — Deterministic 60fps 1080p MP4 Exporter
 * Drives the live Vite/React + MapLibre GL app frame-by-frame via Playwright
 * and pipes lossless PNG frames straight into FFmpeg (no dropped frames!).
 *
 * Usage:
 *   node scripts/export-video.mjs --episode 01-every-rocket-launch-2026 --aspect 16:9 --fps 60 --duration 48
 *   Optional: --audio path/to/instrumental.mp3 --url http://localhost:5173
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, idx, arr) => {
    if (cur.startsWith('--')) acc.push([cur.slice(2), arr[idx + 1] ?? 'true']);
    return acc;
  }, [])
);

const rootDir = path.resolve(process.cwd());
const localBrowsers = path.join(rootDir, 'tools', 'ms-playwright');
if (fs.existsSync(localBrowsers)) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = localBrowsers;
}

async function resolveFfmpeg() {
  try {
    const mod = await import('ffmpeg-static');
    if (mod.default && fs.existsSync(mod.default)) return mod.default;
  } catch {
    // Fallback to local tools/ffmpeg or PATH
  }
  const ffmpegRoot = path.join(rootDir, 'tools', 'ffmpeg');
  if (fs.existsSync(ffmpegRoot)) {
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          const found = walk(full);
          if (found) return found;
        } else if (entry.name.toLowerCase() === 'ffmpeg.exe' || entry.name === 'ffmpeg') {
          return full;
        }
      }
      return null;
    };
    const found = walk(ffmpegRoot);
    if (found) return found;
  }
  return 'ffmpeg';
}

const episode = args.episode || '01-every-rocket-launch-2026';
const aspect = args.aspect === '9:16' ? '9:16' : '16:9';
const fps = Number(args.fps || 30);
const duration = Number(args.duration || 48);
const baseUrl = args.url || 'http://localhost:5173';
const audioPath = args.audio || null;

const width = aspect === '9:16' ? 1080 : 1920;
const height = aspect === '9:16' ? 1920 : 1080;
const outDir = path.join(rootDir, 'output');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `${episode}-${aspect.replace(':', 'x')}-${fps}fps.mp4`);

async function main() {
  const { chromium } = await import('playwright');
  const ffmpegBin = await resolveFfmpeg();
  console.log(`Using ffmpeg: ${ffmpegBin}`);

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--headless=new',
      '--use-angle=d3d11',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--disable-dev-shm-usage',
    ],
  });

  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const targetUrl = `${baseUrl}/?capture=1&episode=${encodeURIComponent(episode)}&aspect=${encodeURIComponent(aspect)}`;
  console.log(`Opening ${targetUrl} (${width}x${height} @ ${fps}fps, ${duration}s)...`);

  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__ATLAS_READY__ === true, { timeout: 60000 });

  const ffArgs = [
    '-y',
    '-f', 'image2pipe',
    '-framerate', String(fps),
    '-i', '-',
  ];
  if (audioPath) {
    ffArgs.push('-i', audioPath, '-shortest', '-c:a', 'aac', '-b:a', '192k');
  }
  ffArgs.push(
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-level', '5.1',
    '-pix_fmt', 'yuv420p',
    '-crf', '15',
    '-preset', 'slow',
    '-movflags', '+faststart',
    outFile
  );

  const ffmpeg = spawn(ffmpegBin, ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
  const totalFrames = Math.ceil(duration * fps);

  for (let i = 0; i < totalFrames; i++) {
    const t = i / fps;
    await page.evaluate((ts) => window.__ATLAS_SEEK__(ts), t);
    const buf = await page.screenshot({ type: 'png' });
    ffmpeg.stdin.write(buf);
    if (i % fps === 0) {
      process.stdout.write(`\rRendered ${i}/${totalFrames} frames (${((i / totalFrames) * 100).toFixed(0)}%)`);
    }
  }

  ffmpeg.stdin.end();
  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  });
  await browser.close();
  console.log(`\nExported: ${outFile}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
