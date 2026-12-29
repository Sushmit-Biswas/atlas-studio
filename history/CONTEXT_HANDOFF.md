# Full Context Handoff — Atlas Studio (Last Updated: Dec 25, 2026)

## 1. Who the User Is & Core Goals
- **Profile:** B.Tech CS student (completed 3rd year), landed a **2-month on-campus summer internship at Microsoft**.
- **Two Separate Tracks:**
  1. **Resume / Placements Track (Done & Green on GitHub):** Top-tier SDE (Google/Microsoft/Uber/Amazon) + Quant/ML/AI.
     - **`QuantCheck`** (`d:\01 Sushmit\MS Visual Code\quantcheck` · public repo `https://github.com/Sushmit-Biswas/quantcheck`, synced at `89056f8`) — **112/112** backend `pytest` + **11/11** frontend `vitest` passing.
     - **`PaperTrade Arena`** (`d:\01 Sushmit\MS Visual Code\papertrade` · public repo `https://github.com/Sushmit-Biswas/papertrade`, synced at `683ad03`) — **16/16** `pytest` passing.
  2. **Money-Making / Creative Video Track (THIS Repo — `atlas-studio`):**
     - Wants to earn **real money** (₹0/mo tool budget, fast-to-build, high automation, **no narrow single-topic lock-in**).
     - Loves **cinematic dark-mode animated maps, 3D globes, true-scale comparisons, and graphic storytelling** inspired by *Connect the Dots — "Every Metro in India"* (57K views in 8 days on a 617-sub channel!).
     - Interests: **Sports (Cricket, Football, TT, Badminton), Tech, AI, Gaming, History, Geography, Science, Megaprojects, Infrastructure**.
     - Voiceover: Cannot record own voice for ~1 week; use **instrumental rhythm/ambient music + SFX + readable captions** right now, then add **own voiceover** (or Apache-2.0 local `kokoro-onnx`) later.

## 2. Critical Late-Dec 2026 Verified Research (Saved in `brain/research/`)
- **🚨 YouTube YPP Doubles Thresholds on Feb 1, 2027:**
  - New ad-revenue applicants on/after Feb 1, 2027 need **1,000 subs + 8,000 watch hours** (up from 4,000) OR **20M Shorts views** (up from 10M). Lower-tier fan funding stays 500 subs + 3,000 hrs / 3M Shorts.
  - Long-form videos (**3–10+ min**) reach watch hours dramatically faster than Shorts!
- **July 2025 "Inauthentic Content" Policy:** Pure mass-produced template-only, text-only/no-voiceover channels risk demonetization. Keep bespoke scenes, real research/commentary, varied modes, and add human voiceover for long-term YPP safety.
- **Tech Stack Choice (Option B — beats Remotion for live MapLibre/Globe + export):**
  - `Vite + React + TypeScript + maplibre-gl v5 (globe projection + setSky) + Tailwind v4 + Playwright + ffmpeg-static` — ₹0/mo, zero API keys (**OpenFreeMap Dark** tiles; note **CARTO Dark Matter now requires an API key in 2026!**), zero team-size license limits.
  - India sovereign borders: `datameet/maps` `india-composite.geojson` stored at `engine/public/geo/india-composite.geojson` (10.76 MB).
- **Verified YouTube Competition Audit (`brain/research/youtube-competition-and-ypp-2027.md`):**
  - **Best First Uploads (Low Competition / Blue-Ocean):** (1) *India’s Transport Map Transformed 2025–2029* (NMIA 1-yr anniversary **Dec 25, 2026**!), (2) *Cricket’s Road to 2027*, (3) *Table Tennis & Badminton 2026 World Map*, (4) *Named AI Gigawatt Campuses + Dholera Fab*.
  - **Saturated Unless Narrowed:** *Every Rocket Launch 1957–2026* (narrowed to Dec 22 Starship double catch + Vikram-I), *Subsea Cables 1858–2026*, *Nuclear 1945–2026*, *MetaBallStudios-style skyscrapers/statues* (narrowed to Dec 2026 construction race: Jeddah 502 m vs Burj Azizi vs stalled The Line), *GTA VI Leonida vs Florida*.

## 3. What Is Built Right Now in `d:\01 Sushmit\MS Visual Code\atlas-studio`
- **Local `D:`-Drive Media Toolchain:**
  - `ffmpeg-static` v6.1.1 (`node_modules/ffmpeg-static/ffmpeg.exe`)
  - `playwright` + Chromium 161 (`tools/ms-playwright/`)
- **Reusable Engine (`engine/`):**
  - `src/types.ts` — Schema supporting `globe`, `map`, `scale` modes + `sceneKind: 'hook' | 'title' | 'chapter' | 'data' | 'outro'`.
  - `src/modes/GlobeMapStage.tsx` — Native MapLibre v5 3D globe + 2D dark map, stripped of noisy multilingual labels, SoI-aligned cached `india-composite.geojson`, crisp dot-to-dot routes & labeled arc endpoints, subtle 2D context labels.
  - `src/modes/ScaleStage.tsx` — **14 true-scale architectural SVG silhouettes** (`Qutub Minar`, `Taj Mahal`, `Statue of Unity`, `Eiffel Tower`, `Empire State`, `Petronas Towers`, `Jeddah Tower Now 502 m`, `One WTC`, `Lotte World`, `Shanghai Tower`, `Merdeka 118`, `Burj Azizi`, `Burj Khalifa`, `Jeddah Tower 1 km target` w/ Level 157 sky-terrace deck).
  - `src/components/HudOverlay.tsx` — Editorial HUD with **tall uncropped hero photo showcase (`object-contain` + blurred atmospheric fill)** and large readable typography.
  - `src/components/SceneCards.tsx` — Full-screen **Cold-Open Hook, Title Reveal, Act/Chapter Bumpers, and YouTube End-Screen Outro** (`Watch Next` cards + `Subscribe` pill).
  - `src/components/TimelineBar.tsx` — Pure visual timeline rail inside video frame + **studio controls docked cleanly OUTSIDE the frame**.
  - `src/components/MiniLocator.tsx` — Top-right India/World locator with glowing active dot.
  - `src/proceduralAudio.ts` — Zero-cost Web Audio API ambient drone & SFX for live preview.
- **22 Real Documentary Photos + Bespoke Art (`engine/public/media/`):**
  - Real Wikimedia/Wikipedia photos for all major landmarks + 2 bespoke twilight illustrations (`nmia-airport.jpg`, `skyroot-vikram.jpg`) + `CREDITS.md`.
- **Episodes Coded (`engine/src/data/episodes.ts`):**
  - **EP 05 (`05-race-to-1000m`)**: **FULL 3:30 (210s)** documentary (Hook → Title → 4 Acts → 14 icons → Outro) + `output/ep05-score.wav` (original ambient score + pulse + sub-bass hits) + `scripts/export-ep05-fast.mjs` (30fps crossfade exporter w/ `img.decode()` wait).
  - **EP 02 (`02-india-mega-transport-2026`)**: 10-beat **112s** prototype (NMIA, Abu Dhabi flight arc, Jewar, Delhi Ring Metro, RRTS, Bengaluru 100+ km, Delhi–Mumbai Expressway, Mumbai–Ahmedabad Bullet Train).
  - **EP 01 (`01-every-rocket-launch-2026`)**: 11-beat **110s** prototype (2026 orbital race, Skyroot Vikram-I, China reuse, Dec 21–22 Starship Flight 16 double catch).

## 4. Fixes Just Applied (Dec 25, 2026)
- **Merdeka 118 blank photo fix:** Verified `merdeka-118.jpg` (233 KB) is valid; added explicit `img.decode()` wait in `export-ep05-fast.mjs` so zero photo boxes can ever render blank.
- **Removed yellow cross on Jeddah Tower Now:** Replaced the crane lines that looked like a `†` cross with a clean flat architectural roof slab.
- **Upgraded Jeddah Tower silhouettes (`502 m` & `1,000 m`):** Matched real photo geometry (sturdy gently tapering prism + vertical flutes + flat Level 157 sky-terrace deck at ~630 m instead of skinny pinched cone/spike).
- **Fixed caption hiding tower labels & tiny text:** Lifted `ScaleStage` baseline (`pb-48`, `pt-36`, `h-[84%]`), raised caption font to large readable `19px` semibold on high-contrast dark card, bumped tower names/heights/gridlines/HUD stats/photo captions for comfortable phone & desktop viewing.

## 5. Exact Open Next Steps
1. **Dec 28, 2026 (`D15` — v3 Fact-Check, Credits & Map Layout):**
   - All **30/30** media files in `engine/public/media/` are credited in `CREDITS.md` (0 missing) and exist on disk (0 broken refs in `episodes.ts`, 0 em-dashes).
   - 8 unverified/synthetic files removed (`nmia-airport.jpg`, `skyroot-vikram.jpg`, `starship-flight.jpg`, `dubai-skyline.jpg`, `burj-khalifa.jpg`, `lotte-world-tower.jpg`, `shanghai-tower.jpg`, `zojila.jpg`); `one-wtc.jpg` replaced with real Commons photo.
   - EP 01 updated to Dec 27, 2026 tally (`307` attempts, `USA 150`, `China 99`, `Russia 19`, `India 4`, `PSLV-C62` failed) + `episodes/01-every-rocket-launch-2026/SOURCES.md`.
   - EP 03 extended to `194s` with Nepal/Namibia/Jersey qualifier beats (`episodes/03-crickets-road-to-2027/SOURCES.md`).
   - Map/globe episodes now show a large animated right-side `.map-photo` panel, glowing traveling route tip (`atlas-head`), and horizontal+vertical `declutter()` label avoidance.
   - **`D16` (v4 Bundled World Map):** Added `engine/src/worldLayers.ts` (`topojson-client` + `world-atlas` Natural Earth 50m) with automatic active-country highlighting, brightened `india-soi-fill` (`#4a6f9f` at `0.9`), zero disputed borders touching India, and `opacityWhenCovered: '0'` on globe markers. Verified visually on EP 01 (USA & India globe) and EP 02 (India/Gulf 2D map) with OpenFreeMap tiles loaded.
   - **`D17` (v5 EP 04 — Longest Rail Tunnels on Earth):** Added `04-longest-rail-tunnels` (~4:08 countdown #8 to #1 + Brenner Base Tunnel 2032), growing `.ranking` bar chart in HUD, and zoom-fade (`5 -> 6.5`) on coarse Natural Earth land. All **9/9** EP 04 Wikimedia Commons photos downloaded, visually verified, and credited in `CREDITS-ep04.md` + master `CREDITS.md` (39/39 total media files credited).
   - **`D18` (Channel Brand):** YouTube channel name chosen: **`Atlas to Scale`**. All on-screen `"Atlas Studio"` strings in `episodes.ts` updated to `"Atlas to Scale"`. (Zero AI-generated images remain in any episode.)
   - **`D19` (EP 05 Launch Pack & Full Re-export):** Replaced `burj-khalifa.jpg`, `lotte-world-tower.jpg`, and `shanghai-tower.jpg` with verified CC0/CC BY 2.0 Wikimedia Commons photos (**42/42** in `CREDITS.md`), updated `launch-pack/ep05-upload-text.txt`, and re-exported full 1080p `output/05-race-to-1000m-animated.mp4`. Ready for YouTube upload!
   - **`D20` (EP 06 — Longest Suspension Bridges on Earth):** Added `06-longest-suspension-bridges` (`232s`, `mode: 'span'`) with `SpanStage.tsx` (`PX_PER_M = 760 / 2400`), fetched and visually verified **9/9** Wikimedia Commons photos (**51/51** in `CREDITS.md`), and exported full 1080p `output/06-longest-suspension-bridges-animated.mp4`.
2. **Double-check GitHub visibility:** Verify `Sushmit-Biswas/atlas-studio` is set to **Private** (since `history/transcript-full.jsonl` is tracked).
3. **Publish before making EP 06:** Export & upload **EP 05** first, then **EP 04** a few days later, and compare viewer retention before starting EP 06.
4. **Full exports pending:** `04-longest-rail-tunnels` (full 248s MP4), EP 01, EP 02, EP 03, plus vertical **9:16 export** for Shorts.
5. Add **user's own voiceover** (when available) or local `kokoro-onnx` (Apache 2.0) narration for YPP safety.
6. Build next high-value blue-ocean episodes: **TT & Badminton 2026 World Map**, **AI Gigawatt Campuses + Dholera Fab**.
