# Atlas Studio 🌍

A **₹0/month reusable visual documentary engine** for building cinema-grade dark-mode **3D globe animations**, **2D vector maps** (with Survey of India–aligned borders), and **true-scale skyline comparisons** — both as an **interactive website** and as **frame-accurate 60fps 16:9 / 9:16 MP4 videos**.

## Structure

```text
atlas-studio/
├── brain/research/          # Ranked Dec 2026 episode plan, tech stack & audio guide
├── engine/                  # Vite + React + TypeScript + MapLibre GL JS + D3 app
│   ├── public/geo/          # Local India SoI-aligned GeoJSON boundary overlay
│   └── src/
│       ├── components/      # HUD overlay, MiniLocator, TimelineBar
│       ├── modes/           # GlobeMapStage (3D Globe / 2D Map) & ScaleStage
│       └── data/            # Episode registry & TypeScript schema
├── episodes/                # Modular episode folders (01 rocket launches, 02 India transport)
├── scripts/export-video.mjs # Deterministic Playwright -> FFmpeg 60fps MP4 exporter
└── output/                  # Rendered MP4 exports
```

## Quick Start

```powershell
cd "d:\01 Sushmit\MS Visual Code\atlas-studio\engine"
npm install
npm run dev
```

Open the local URL printed by Vite to preview **Episode #1 (Every Rocket Launch of 2026)** and **Episode #2 (India's Transport Map 2025–2029)** interactively—switch between **16:9 (YouTube)** and **9:16 (Shorts/Reels)**, scrub the timeline, enable procedural ambient/SFX audio, and hit Play!

The episode selector also includes EP 03, *Cricket's Road to 2027*. Its sources and map-route caveats are in [`episodes/03-crickets-road-to-2027/SOURCES.md`](episodes/03-crickets-road-to-2027/SOURCES.md).

## Exporting Silky 60fps MP4 (No Laggy Screen Recording)

Requires Playwright + FFmpeg (`npm i -D playwright` + `winget install Gyan.FFmpeg`):

```powershell
cd "d:\01 Sushmit\MS Visual Code\atlas-studio"
node scripts/export-video.mjs --episode 01-every-rocket-launch-2026 --aspect 16:9 --fps 60 --duration 48
```
*(Add `--audio path/to/instrumental.mp3` to mix royalty-free music or your own voiceover track.)*

## Research Notes
- Ranked Episode Master Plan: [`brain/research/ranked-episode-plan.md`](brain/research/ranked-episode-plan.md)
- Verified Tech Stack & Audio Guide: [`brain/research/tech-stack-and-audio.md`](brain/research/tech-stack-and-audio.md)
- EP 03 cricket source notes: [`episodes/03-crickets-road-to-2027/SOURCES.md`](episodes/03-crickets-road-to-2027/SOURCES.md)
