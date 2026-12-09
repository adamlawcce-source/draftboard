# DraftBoard — Junie guidelines

Cloud9 x JetBrains hackathon: League of Legends scouting board.
Vanilla static app, no build step: `index.html`, `styles.css`, `app.js`, `dataset.json` (2,108 real 2025 pro games, Leaguepedia CC-BY-SA + Data Dragon).

Rules:
- Deterministic, evidence-backed suggestions only. Every ban/pick row must show its numbers (games, win rate, ban rate). Never invent stats.
- Keep the formula documented in README and covered by `tests.mjs`.
- After any change: `node --check app.js && node tests.mjs` must pass 18/18 (or more if you add tests).
- Run locally: `python3 -m http.server 8000` then http://localhost:8000
- Keep footer attribution (Leaguepedia CC-BY-SA, Data Dragon, not endorsed by Riot).
- Log every Junie/Air task in `AI_SHOWCASE.md` in the same change: tool, files touched, prompt used, date.
