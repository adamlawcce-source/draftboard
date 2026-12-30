# AI Showcase

> **Keep this honest.** This page records what actually happened, not what is planned.

## This slice

DraftBoard (this `index.html` / `styles.css` / `app.js` / `tests.mjs` slice) was built with **Freebuff**.

The original slice was created with Freebuff. Junie later made the leaderboard animation changes documented below (2026-12-14, on Abdo's Windows PC); this does not attribute the original slice to JetBrains AI. The Draft Duel game mode (2026-12-14) and the Fearless Bo5 draft simulation (2026-12-14) were built by Muse subagents, not JetBrains tools.

## JetBrains setup and use

JetBrains All Products Pack + AI Ultimate licenses were redeemed on **2026-12-09**.

JetBrains Air and WebStorm remain intended for future steps. Junie has now completed the specific leaderboard animation task logged below.

## JetBrains step attempted 2026-12-09 — blocked on sign-in

- Junie CLI **26.9.7** installed on the Linux VM via npm (`@jetbrains/junie`, `~/workspace/.npm-global/bin/junie`); `junie --version` verified.
- First real task attempted in this folder. Junie refused: *"Cannot find authorization. Please authenticate before running Junie."* — it needs the JetBrains account sign-in / an API key from https://junie.jetbrains.com/cli, which only the account owner can provide. **No JetBrains tool has edited this code yet.**
- Prepared so the step can run immediately after sign-in (config only, not usage): `.junie/AGENTS.md` guidelines, `.idea/` WebStorm module, exact steps + ready-to-paste first task in `JETBRAINS-SETUP.md`.
- Tests re-verified after prep: `node tests.mjs` 18/18 pass.

## Junie authenticated 2026-12-09 — backend connection failed

- Junie CLI token stored in Secure Vault as `custom.junie`, helper `~/workspace/custom-connectors/custom.junie/bin/junie.py` passes only the surrogate.
- Two real task runs on this project printed "Authenticated successfully", then "Connection failed. Check the network connection" and `Failed to build 'issue.md.junie_standalone'`.
- No JetBrains tool has edited this code yet. Tests re-verified: `node --check app.js` OK, `node tests.mjs` pass, fail 0.
- Next step: register Junie model backend host for surrogate egress, or run Junie on Abdo device, then rerun first task and screenshot.

## Junie retry 2026-12-09 evening — same backend failure

- Retried real task on VM: "Authenticated successfully", then "Connection failed" / `Failed to build 'issue.md.junie_standalone'`. No code edited.
- Backend hosts identified from JetBrains firewall docs: `api.jetbrains.ai`, `api.jetbrains.cloud`, `api.app.prod.grazie.aws.intellij.net`, `auth.grazie.ai` — not yet registered on connector; reconnect with these hosts + token re-entry required, then rerun.
- Note: Junie on Abdo's Windows PC reported "Your license has been blocked" — license state may also need JetBrains support.
- Tests: `node --check app.js` OK, `node tests.mjs` fail 0.

## Junie retry after backend-host reconnect 2026-12-09 19:43 UTC

- Connector reconnected with Junie backend hosts; reran the real first task (last-10 W/L chips + test + showcase log) via `custom.junie` helper.
- Result unchanged: "Authenticated successfully", then "Connection failed. Check the network connection" / `Failed to build 'issue.md.junie_standalone'`. No files edited by Junie (timestamps unchanged).
- Likely cause is the account license state, not egress: Junie on Abdo's Windows PC (26.12.1, official installer) reported "Your license has been blocked. Contact support for assistance." on the same account/prompt.
- Verified after run: `node --check app.js` OK, `node tests.mjs` 18/18 pass.
- Next: JetBrains support to unblock license, then rerun this exact task; do not claim JetBrains-assisted code until a run actually edits files.

## Junie retry after license activation 2026-12-09 20:03 UTC

- Licenses activated via email links and verified active on account (All Products Pack + AI Ultimate, billing date 2027-02-09, no payment method added); Junie account page shows no blocked notice. Junie CLI on Abdo's Windows PC still reported "Your license has been blocked" after re-login; support email sent to JetBrains Sales.
- Retried the real first task on VM via `custom.junie` helper: "Authenticated successfully", then "Connection failed. Check the network connection" / `Failed to build 'issue.md.junie_standalone'`. No files edited by Junie (timestamps unchanged).
- Verified after run: `node --check app.js` OK, `node tests.mjs` fail 0.
- Next: JetBrains support reply on blocked license, then rerun this exact task; do not claim JetBrains-assisted code until a run actually edits files.

## Local leaderboard added 2026-12-13 — not JetBrains

- Built by a Muse subagent (not a JetBrains tool) after Junie was retried on
  2026-12-13 and failed again: "Authenticated successfully", then
  "Connection failed. Check the network connection" /
  `Failed to build 'issue.md.junie_standalone'`. At the time, no JetBrains tool
  had edited the code; the later animation change is recorded below.
- Feature (booth mini-game requirement): "Best draft plans" panel — plan
  score is the average of the recommended ban and pick scores; Save plan
  stores the top 5 (player name optional, teams, score, bans/picks, date) in
  `localStorage` under `draftboard.leaderboard.v1`; Next player cleanly
  resets teams/champions/name for the next player while keeping the board;
  Reset leaderboard clears it after confirmation. Duplicate saves of the
  same plan are blocked; storage failures (blocked localStorage) degrade to
  in-memory with a status note.
- Files touched: `app.js` (pure leaderboard logic + UI wiring),
  `index.html` (panel), `styles.css` (panel styles + print rules),
  `tests.mjs` (9 new leaderboard tests), `screenshot-leaderboard.png`.
- Verified 2026-12-13: `node --check app.js` OK; `node tests.mjs` 28/28
  pass (was 19). Served over local HTTP and driven in headless Chromium:
  save ranked #1, duplicate blocked, second plan sorted below, Next player
  reset kept the board, board survived reload, reset cleared storage, no
  console errors.

## Evidence log (to fill in as real work happens)

Replace each row with a real artifact once the step is genuinely done. Leave a row blank rather than inventing evidence.

| Step | Tool | File(s) touched | Prompt / instruction used | Screenshot or link | Date |
| --- | --- | --- | --- | --- | --- |
| Initial static board | Freebuff | `index.html`, `styles.css`, `app.js`, `tests.mjs`, `README.md` | Build DraftBoard per `FREEBUFF-PROMPT.md` | _(screenshot to add)_ | 2026-12-09 |
| Local leaderboard (top-5 draft plans, Next player reset) | Muse subagent (Junie still blocked) | `app.js`, `index.html`, `styles.css`, `tests.mjs` | Add localStorage leaderboard, top 5 with date/teams, reset + clean reset between players, tests | `screenshot-leaderboard.png` | 2026-12-13 |
| Leaderboard entry animation | Junie (Abdo's Windows PC) | `app.js`, `styles.css`, `tests.mjs`, `README.md`, `AI_SHOWCASE.md` | “Review this project and improve the leaderboard panel: add a small animation when a new plan enters the top 5. Keep all tests passing.” | — | 2026-12-14 |
| Draft Duel booth mini-game (90s ban/pick rounds, streak, top-5 board) | Muse subagent (not JetBrains) | `app.js`, `index.html`, `styles.css`, `tests.mjs`, `README.md`, `AI_SHOWCASE.md` | Build a real booth mini-game on the same dataset: timed ban/pick rounds from 4 choices scored on real evidence, 90-second session, score + streak, top-5 local leaderboard, Next player reset; coach board stays accessible | `screenshot-duel-round.png`, `screenshot-duel-feedback.png`, `screenshot-duel-finish.png` | 2026-12-14 |
| Fearless Bo5 draft simulation (best-of-5, locked-out picks, evidence suggestions, series score, reset) | Muse subagent (not JetBrains) | `app.js`, `index.html`, `styles.css`, `tests.mjs`, `README.md`, `AI_SHOWCASE.md` | Upgrade DraftBoard with Fearless mode: best-of-5 series, champions picked in earlier games locked out, evidence-based ban/pick suggestions per game from the 2,108-game dataset, series score, reset; keep Draft Duel and coach board | `screenshot-fearless.png`, `screenshot-fearless-draft.png` | 2026-12-14 |
| Fearless series plan export (one-page printable plan of the actual series) | Junie + WebStorm on Abdo's PC (first version), then Muse subagent (adaptation/merge) | `app.js`, `index.html`, `styles.css`, `tests.mjs`, `AI_SHOWCASE.md` | "Build the final DraftBoard improvement, a one-page series plan export… Work in WebStorm with Junie… document the real Junie/WebStorm use in AI_SHOWCASE.md" | — | 2026-12-15 |
| Next refactor | JetBrains (Air / Junie / WebStorm) | _TBD_ | _TBD_ | _TBD_ | _TBD_ |
| Tests / review pass | JetBrains | _TBD_ | _TBD_ | _TBD_ | _TBD_ |

## Ground rules

- Every claim here must point to a real file, prompt, or screenshot.
- Update the table in the same change that does the work.
- If something was assisted, say which tool and which part; if it was not, say so.

## Leaderboard entry animation — 2026-12-14 — Junie on Abdo's PC

- Tool: Junie CLI 26.12.1 on Abdo's Windows PC (JetBrains AI, Claude Opus 5
  Low Eco per the session screenshot; 0.53 credits, 34.02 remaining).
  Junie on the Linux VM still failed with "Connection failed" — the real
  JetBrains step happened on Abdo's machine, and the changed files were
  sent back and merged. Prompt: “Review this project and improve the
  leaderboard panel: add a small animation when a new plan enters the
  top 5. Keep all tests passing.”
- Files touched: `app.js`, `styles.css`, `tests.mjs`, `README.md`, and `AI_SHOWCASE.md`.
- A newly saved plan is briefly highlighted only if it receives a leaderboard rank; reduced-motion preferences disable the animation.
- Verified: `node --check app.js` and `node tests.mjs` (29 tests at the time).

## Draft Duel booth mini-game — 2026-12-14 — Muse subagent (not JetBrains)

- Why: the coach board alone is a stats board, not the Event Mini Game the
  Cloud9 category asks for. Draft Duel puts a real game in front and keeps
  the board behind a "Coach board" toggle.
- Game: 90-second session; rounds alternate BAN/PICK between teams with
  40+ games in the 2,108-game snapshot; 4 champion choices per round
  (tap or keys 1–4); evidence hidden until answering, then revealed on
  every card. Points = `round(100 × chosen score ÷ best score)` using the
  same ban/pick evidence scores as the board, +25 for the exact best
  call, streak bonus +10 per consecutive best call (max +50). S/A/B/C/D
  finish grade, top-5 local leaderboard (`draftboard.duel.v1`, separate
  from the draft-plan board), Play again, and Next player clean reset
  (name/clock/score cleared, leaderboard kept). Session engine is pure
  and seedable (`createDraftDuel` / `answerDraftDuel` / `tickDraftDuel`).
- Files touched: `app.js` (pure game engine + UI), `index.html` (game
  panel first, board wrapped behind toggle), `styles.css` (game styles,
  responsive, print hides the game), `tests.mjs` (9 new game tests),
  `README.md`, `AI_SHOWCASE.md`, `screenshot-duel-*.png`.
- Verified 2026-12-14: `node --check app.js` OK; `node tests.mjs` 38/38
  pass (was 29). Served over local HTTP and played in headless Chromium:
  start screen with board hidden, BAN round with 4 choices, perfect-call
  feedback with evidence reveal, keyboard answer on the PICK round,
  auto-advance, finish screen, save to leaderboard rank #1, Next player
  reset kept the board, coach board toggle both ways, leaderboard
  survived reload. Only console errors were the deliberately blocked
  remote champion icons (initial-letter fallback shows instead).
- Not deployed and not submitted yet, per instructions.

## Fearless Bo5 draft simulation — 2026-12-14 — Muse subagent (not JetBrains)

- Why: Abdo ordered the Fearless upgrade the same day Draft Duel landed;
  published competitors already ship full Fearless simulation, and the
  coach board alone was below that level.
- Mode: third view ("Fearless Bo5") beside Draft Duel and the coach
  board. Best-of-5, first to 3; 3 bans per team alternating, then picks
  in 1-2-2-2-2-1 order; sides swap every game. Every champion picked in
  an earlier game is locked out for the rest of the series for both
  teams (shown in a locked-out tray, removed from suggestions, rejected
  if played); bans do not lock. Each user turn offers 8 evidence
  suggestions using the board's ban/pick formulas; the opponent coach
  auto-answers with its top suggestion. Draft strength (average
  pick-evidence score + snapshot win-rate prior) gives a 15–85% model
  estimate; Simulate game draws the winner from it with a seeded RNG.
  Series score, game history, and Reset series are always visible.
- Files touched: `app.js` (pure series engine + UI), `index.html`
  (Fearless panel + view toggle + footer formula), `styles.css`
  (Fearless styles, responsive, print hides it), `tests.mjs` (7 new
  tests), `README.md`, `AI_SHOWCASE.md`, `screenshot-fearless*.png`.
- Verified 2026-12-14: `node --check app.js` OK; `node tests.mjs` 45/45
  pass (was 38). Engine smoke-tested on the real dataset (T1 vs Gen.G):
  five seeded series all completed, up to 50 unique picks with no
  champion picked twice. Served over local HTTP and driven in headless
  Chromium: Fearless view opens with 8 suggestions (top ban Galio vs
  Gen.G), game 1 drafted by top suggestion (3 bans / 5 picks each),
  simulated (Gen.G took game 1, model 36.8% for T1), 10 locked-out
  chips shown, game 2 sides swapped with no locked champion suggested,
  coach board and Draft Duel still reachable, reset cleared score and
  lockout. Only console errors were the sandbox-blocked remote champion
  icons (initial-letter fallback).
- Not deployed and not submitted yet, per instructions.

## Fearless series plan export — 2026-12-15 — Junie/WebStorm first version, Muse adaptation

- First version built on Abdo's Windows PC by Hermes (his desktop agent)
  working in WebStorm with Junie, from this prompt: "build the final
  DraftBoard improvement, a one-page series plan export. In the Fearless
  Bo5 mode, add an Export Series Plan button that produces a clean
  one-page printable view: both teams, bans and picks per game, evidence
  numbers behind each pick, and the series score. Work in WebStorm with
  Junie… keep all existing tests passing, add tests for the export, and
  document the real Junie/WebStorm use in AI_SHOWCASE.md."
- His copy was older than the deployed app (29-test base, before the
  Fearless simulation landed here). On that copy he added
  `generateSeriesPlan` / `renderSeriesPlan` / `exportSeriesPlan`, a
  series-plan panel with team selectors and generate/export buttons,
  series-plan styles, and 4 new tests; verified on his copy:
  `node --check app.js` OK, `node tests.mjs` 33/33 pass (was 29). The
  five changed files reached this workspace as a zip Abdo sent himself
  (`draftboard_changes.zip`: `app.js`, `index.html`, `styles.css`,
  `tests.mjs`, `AI_SHOWCASE.md`).
- Adaptation/merge by a Muse subagent (not JetBrains), because his
  generated plan repeated identical bans/picks every game, which breaks
  the real Fearless lockout, and overwriting current files would have
  regressed Fearless mode. The merged export instead prints the actual
  series state: `buildSeriesPlan(series, data)` snapshots every
  simulated game plus the in-progress draft, with per-pick evidence
  score/text from the same pick formula, winner and model probability
  when known, and the locked-out list; `renderSeriesPlan(plan)` renders
  it as escaped one-page HTML reusing his `series-plan` class names and
  styles, adapted to the current stylesheet with print rules. An
  "Export Series Plan" button in the Fearless panel (disabled until
  something is drafted) prints only that plan.
- Files touched in the merge: `app.js` (pure plan builder/renderer +
  button wiring), `index.html` (export button + print-only container),
  `styles.css` (series-plan styles + print rules), `tests.mjs`
  (4 new tests: played series, in-progress draft, null safety,
  HTML escaping), `AI_SHOWCASE.md` (this entry).
- Verified 2026-12-15: `node --check app.js` OK; `node tests.mjs`
  49/49 pass (was 45). Engine smoke test on the real dataset
  (T1 vs Gen.G, seeded): full series completed 2–3, plan held all
  5 games with 50 locked-out picks and rendered to HTML. The print
  view itself was not visually checked in a browser in this merge.
- Not deployed and not submitted yet, per instructions.

## Decision features + model validation — 2026-12-15 — Muse subagent (not JetBrains)

- Built by a Muse subagent on Mica's VM at Abdo's approval of the full
  plan; no JetBrains tool was used for this part and none is claimed.
- Dataset finding first: `dataset.json` holds full per-match records
  (2,108 games with date, picks, bans, winner, game length, per-player
  stats), team aggregates (`picks`, `bansBy`, `bansAgainst`), and
  champion name/tags only — no in-game timeline or phase data.
- **Opponent ban forecast** (`predictOpponentBans`): ranks your pool by
  opponent ban tendency blended with your pick-evidence value, lockout
  applied, each threatened champion paired with a prepared alternative
  (same role tag preferred, alternatives never repeated).
- **Decision line** (`decisionLine`): one sentence per turn — top
  suggestion vs runner-up, score gap, win rates, ban counts.
- **Comp phase comparison** (`compPhaseComparison`): early/mid/late
  bars from champion win rates in short/mid/long games. Explicitly a
  proxy (game length stands in for phase), labelled in the UI.
- **Model proof** (`etl/model_check.mjs`): the old hand-set probability
  formula scored 60.7% / Brier 0.258 on a chronological holdout —
  worse than a coin flip on Brier and worse than team win rate alone.
  It was replaced by logistic regression fitted on the first 80% of
  games (walk-forward features, regularisation by inner chronological
  CV, no holdout tuning) and evaluated once on the last 422 games:
  **62.8% accuracy, Brier 0.229**, vs coin flip 50.5%/0.250 and
  higher-win-rate-team 65.2%/0.236. Honest read: team strength carries
  most of the signal; the draft term improves calibration, not raw
  accuracy. The script regenerates `model-check.json` and the shipped
  `MODEL_CHECK` coefficients in `app.js`, and the UI shows the metric
  with its baselines next to the estimate.
- Verified 2026-12-15: `node --check app.js` OK; `node tests.mjs`
  53/53 pass (was 49; 4 new tests). Real-dataset smoke test (T1 vs
  Gen.G): forecast, decision line, phase bars, simulation and
  next-game forecast all produced sane output. UI not visually checked
  in a browser in this step; not deployed, not submitted.
