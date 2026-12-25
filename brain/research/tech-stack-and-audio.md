# Atlas Studio — Verified Tech Stack & Audio Pipeline (Dec 2026, ₹0/mo)

## Chosen Architecture: **Option B — Vite + React + TypeScript + MapLibre GL JS v6 + D3 + Playwright + FFmpeg**

### Why This Beats Remotion for Atlas Studio
- **Native Interactive Website:** Works immediately as a sleek interactive web app (live camera, click-to-seek timeline, mode/aspect switcher) AND exports lossless **60fps 1080p/4K MP4** via deterministic frame-by-frame capture.
- **No MapLibre/WebGL Sync Fragility:** Remotion requires fragile `useDelayRender()` hacks around async MapLibre tiles and risks Chromium ANGLE memory leaks across long sequences. With `window.__ATLAS_SEEK__(t)` + MapLibre `'idle'` wait + Playwright screenshot piping into FFmpeg, every frame is pixel-exact and deterministic.
- **100% Free & MIT/Open-Source:** Zero team-size limits or licensing caveats forever. (Note: Remotion is also ₹0 for solo/≤3 creators if ever needed later for pure kinetic-typography assembly.)

## Basemap, Globe & Boundaries (₹0, Zero Paid Keys)
- **MapLibre GL JS v6:** Native `globe` & `vertical-perspective` projections + atmosphere/fog + smooth `flyTo`.
- **Online Default Tiles:** **OpenFreeMap Dark** (`https://tiles.openfreemap.org/styles/dark`) — ₹0, no API key, commercial use allowed. *(Avoid unkeyed CARTO Dark Matter — as of 2026 it watermarks tiles without a free email-issued API key!)*
- **Offline / 4K Render Upgrade:** **Protomaps / PMTiles** (`pmtiles` CLI + `@protomaps/basemaps` dark flavor) for zero network jitter during long 4K renders.
- **India Sovereign Borders:** `datameet/maps` `india-composite.geojson` stored locally at `engine/public/geo/india-composite.geojson` (CC BY 4.0 — credit *Data{Meet} India community*). Always mask default South Asia borders when drawing India maps.

## Free Audio & Future Voiceover (₹0, Monetization-Safe)
- **Procedural In-Engine Audio (Built In):** Subtle Web Audio API ambient drone + launch/event ticks + milestone bass pulses (works instantly with zero downloads!).
- **Royalty-Free Instrumental Music:** **Pixabay Music** (safe cross-platform: YouTube + Reels + X + web; save license doc for rare Content ID disputes) and **YouTube Audio Library** (YouTube-only).
- **SFX:** **Freesound.org** filtered strictly to **`CC0`** (no attribution, commercial OK).
- **Future Voiceover (Local, ₹0, Legal):**
  - **Recommended:** **Kokoro-TTS (`kokoro-onnx`)** — Apache 2.0, runs offline, supports English (US/UK) **and Hindi**. Or record **your own voice** + free Audacity cleanup (best for YPP authenticity!).
  - **Avoid for monetized YT:** `edge-tts` (unofficial wrapper over Microsoft Edge cloud endpoint — ToS/commercial gray zone).

## Deterministic 60fps Video Export Pipeline
1. Install Playwright Chromium + FFmpeg locally once (or via `@ffmpeg-installer/ffmpeg`).
2. `node scripts/export-video.mjs --episode 01-every-rocket-launch-2026 --aspect 16:9 --fps 60`
3. Launches Chrome with `--headless=new --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`.
4. Calls `window.__ATLAS_SEEK__(t)` for every frame, waits for MapLibre `'idle'`, captures lossless PNG, pipes into FFmpeg (`libx264 -pix_fmt yuv420p -crf 15 -preset slow`).
5. Optional `--audio path/to/music.mp3` muxes instrumental track / voiceover cleanly into final MP4 in `output/`.
