# AI Agent Handoff — `atlas-studio`

> **For Claude / Gemini / ChatGPT / GitHub Copilot:**
> Read `history/CONTEXT_HANDOFF.md` and `history/DECISIONS.md` **first** before planning or editing any code. That gives you the full conversation context, user preferences, constraints, current status, and exact next steps so the user never has to re-explain anything.

## Quick Rules (Always Respect)
1. **Use `D:` drive** for installs, caches, Playwright browsers (`tools/ms-playwright`), and FFmpeg (`ffmpeg-static`) — user has low free space on `C:`.
2. **Do NOT use Teamwork orchestrator** — work directly (or with normal focused subagents only when asked).
3. **Never ship bare/low-effort visuals:** Every YouTube video needs a **Cold-Open Hook → Title Card → Act Chapters → Rich Uncropped Media (`object-contain` + blurred fill) → Accurate Silhouettes/Geo → End-Screen Outro**, **3–5+ minutes**, with **large high-contrast readable typography** and **zero overlapping labels**.
4. **India Map Compliance:** Always use `engine/public/geo/india-composite.geojson` (DataMeet / Survey of India-aligned) with default basemap South Asia country borders hidden.
5. **Budget:** Strictly **₹0/month** (free/OSS tools, Wikipedia/CC photos, original procedural/Pixabay/Freesound CC0 audio, future self-recorded voiceover or Apache-2.0 `kokoro-onnx`).
6. **Keep `history/` updated:** Whenever major decisions or milestones happen, append a short entry to `history/DECISIONS.md` and update `history/CONTEXT_HANDOFF.md`.
