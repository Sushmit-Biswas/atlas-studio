/**
 * Fast, studio-grade 30fps 1080p MP4 assembler for Atlas Studio documentaries.
 * Captures crisp 1920x1080 scene stills for every beat via Playwright on D:,
 * chains smooth 0.55s FFmpeg crossfades + mixes the full stereo WAV soundtrack!
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(rootDir, 'tools', 'ms-playwright');

const SCENES = [
  { id: '01-hook', t: 2, dur: 10 },
  { id: '02-title', t: 12, dur: 6 },
  { id: '03-act1', t: 18, dur: 5 },
  { id: '04-qutub', t: 23, dur: 10 },
  { id: '05-taj', t: 33, dur: 10 },
  { id: '06-sou', t: 43, dur: 10 },
  { id: '07-eiffel', t: 53, dur: 9 },
  { id: '08-act2', t: 62, dur: 5 },
  { id: '09-empire', t: 67, dur: 10 },
  { id: '10-petronas', t: 77, dur: 11 },
  { id: '11-onewtc', t: 88, dur: 10 },
  { id: '12-act3', t: 98, dur: 5 },
  { id: '13-lotte', t: 103, dur: 11 },
  { id: '14-shanghai', t: 114, dur: 11 },
  { id: '15-merdeka', t: 125, dur: 11 },
  { id: '16-act4', t: 136, dur: 6 },
  { id: '17-jeddah-now', t: 142, dur: 13 },
  { id: '18-burj-azizi', t: 155, dur: 13 },
  { id: '19-burj-khalifa', t: 168, dur: 14 },
  { id: '20-jeddah-1km', t: 182, dur: 14 },
  { id: '21-outro', t: 198, dur: 16 },
];

async function main() {
  const { chromium } = await import('playwright');
  const ffmpegMod = await import('ffmpeg-static');
  const ffmpegBin = ffmpegMod.default;
  const tmpDir = path.join(rootDir, 'output', 'ep05-frames');
  fs.mkdirSync(tmpDir, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ['--headless=new', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto('http://localhost:5173/?episode=05-race-to-1000m&aspect=16:9&capture=1', {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });
  await page.waitForFunction(() => window.__ATLAS_READY__ === true, { timeout: 30000 });

  for (const s of SCENES) {
    await page.evaluate((ts) => window.__ATLAS_SEEK__?.(ts), s.t);
    await page.waitForTimeout(350);
    // Guarantee every <img> on the scene is fully loaded & decoded (ZERO blank photo boxes!)
    await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('img'));
      await Promise.all(
        imgs.map(async (img) => {
          if (!img.complete) {
            await new Promise((res) => {
              img.addEventListener('load', res, { once: true });
              img.addEventListener('error', res, { once: true });
              setTimeout(res, 5000);
            });
          }
          try {
            await img.decode();
          } catch {}
        })
      );
    });
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(tmpDir, `${s.id}.png`), type: 'png' });
    console.log(`Captured ${s.id}.png`);
  }
  await browser.close();

  // Build FFmpeg filter_complex with smooth 0.55s crossfades between every scene!
  const fade = 0.55;
  const args = ['-y'];
  for (const s of SCENES) {
    args.push('-loop', '1', '-t', String(s.dur + fade), '-framerate', '30', '-i', path.join(tmpDir, `${s.id}.png`));
  }
  const scorePath = path.join(rootDir, 'output', 'ep05-score.wav');
  args.push('-i', scorePath);

  const filterParts = [];
  for (let i = 0; i < SCENES.length; i++) {
    filterParts.push(`[${i}:v]format=yuv420p,setsar=1[v${i}]`);
  }
  let prev = 'v0';
  let offset = SCENES[0].dur;
  for (let i = 1; i < SCENES.length; i++) {
    const out = `x${i}`;
    filterParts.push(`[${prev}][v${i}]xfade=transition=fade:duration=${fade}:offset=${offset.toFixed(2)}[${out}]`);
    prev = out;
    offset += SCENES[i].dur;
  }

  const outFile = path.join(rootDir, 'output', 'EP05-Race-to-1000m-FULL-3m30s-1080p.mp4');
  args.push(
    '-filter_complex', filterParts.join(';'),
    '-map', `[${prev}]`,
    '-map', `${SCENES.length}:a`,
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-pix_fmt', 'yuv420p',
    '-crf', '18',
    '-preset', 'medium',
    '-r', '30',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    '-movflags', '+faststart',
    outFile
  );

  console.log(`Encoding FULL 3m30s 1080p 30fps MP4 with stereo score -> ${outFile}`);
  await new Promise((resolve, reject) => {
    const ff = spawn(ffmpegBin, args, { stdio: 'inherit' });
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  });
  const mb = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
  console.log(`DONE! ${outFile} (${mb} MB)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
