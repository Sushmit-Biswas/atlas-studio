# Portable Chat History & Multi-AI Handoff Folder

This folder stores the **complete context and raw transcript** of how `atlas-studio` (and the earlier `quantcheck` / `papertrade` resume projects) were planned and built — so you can switch freely between **Claude, Gemini, ChatGPT, or GitHub Copilot** without losing context.

## Files
- [`CONTEXT_HANDOFF.md`](CONTEXT_HANDOFF.md) — **START HERE.** Crisp structured briefing covering goals, background, earlier projects, tech decisions, Dec 2026 research, what's built, and exact open TODOs.
- [`DECISIONS.md`](DECISIONS.md) — Numbered log of every major decision and why it was made.
- `transcript-full.jsonl` — Full raw conversation transcript exported from Antigravity.

## How to Switch to Another AI in 10 Seconds
Paste this prompt into **Claude / ChatGPT / Gemini / Copilot**:

```text
Read `AGENTS.md`, `history/CONTEXT_HANDOFF.md`, and `history/DECISIONS.md` in this repo (`atlas-studio`).
Also check `brain/research/` if we're working on episode topics, YouTube policies, or audio/tech stack.
Follow all constraints in `AGENTS.md` (use D: drive, ₹0/mo stack, uncropped media, real intro/chapters/outro, 3–5+ min length).
Confirm you understand our current state and ask what we should tackle next.
```
