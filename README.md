# DraftBoard — evidence-based Fearless draft analysis for coaches

DraftBoard helps a League of Legends coach make one clear draft decision
per turn, backed by **2,108 real 2025 professional games** (56 teams,
173 champions, 336 players). In **Fearless best-of-five** mode, champions
picked in earlier games are locked out for the rest of the series, exactly
like the real format. Every turn shows a single decision sentence — the top
suggestion, the runner-up, and the evidence gap between them. Between games,
DraftBoard forecasts the opponent's next bans with a ready alternative for
each, compares both compositions across early, mid and late game (labelled
as an estimate from game-length data), and exports the full series plan as a
one-page printout for the booth.

A 90-second **Draft Duel** mini-game teaches the same evidence interactively:
ban or pick against a real opponent, then see why the best call was best.

The model is validated honestly: logistic regression trained on the first
1,686 games and evaluated once on a 422-game chronological holdout it never
saw — **62.8% accuracy**, above a coin flip (50.5%), with all baselines
published in `model-check.json`. Note the simple higher-team-win-rate
baseline scores 65.2% accuracy on the same holdout, higher than the model;
the model's edge is calibration (Brier), not raw accuracy. We do not claim
it beats every baseline.

Live: https://draftboard-one-omega.vercel.app

No build step, no framework, no external JavaScript libraries — plain HTML,
CSS, and vanilla JS working from the bundled `dataset.json`. Built with
JetBrains tools; full provenance log in `AI_SHOWCASE.md`.

## Fearless Bo5 (best-of-5 draft simulation)

- Pick your team and the opponent, then draft a full **best-of-5**
  (first to 3). Each game runs the standard draft order: **3 bans per
  team** alternating, then picks in **1-2-2-2-2-1** order. Sides swap
  every game — your team is blue in games 1, 3 and 5.
- **Fearless lockout:** every champion picked in an earlier game is
  unavailable for the rest of the series, to **both** teams. Locked-out
  champions are shown in their own tray and are removed from every
  suggestion; trying to play one is rejected. Bans do not lock — a
  champion banned in game 1 can be banned again later, as in real
  Fearless draft.
- On your turn you get **8 evidence suggestions** with scores (the same
  ban/pick formulas as the coach board, lockout applied); tap one to
  lock it in. The **opponent coach** then answers automatically, always
  taking its top evidence suggestion, until your next turn.
- After each draft, **draft strength** (average pick-evidence score per
  team) feeds a logistic win-probability model (blue-side intercept,
  draft-score diff, smoothed team win-rate diff), clamped to 15–85%.
  **Simulate game** draws the winner from that estimate with a seeded
  RNG, so a stronger draft is favoured, never guaranteed. Series score,
  per-game history, and a **Reset series** button (score, lockout and
  history cleared) are always visible. Sessions are
  seedable/deterministic for testing.
- **Decision line:** above the suggestions, one sentence names the top
  ban/pick, the runner-up, the score gap, and the win-rate/ban numbers
  behind the call.
- **Opponent ban forecast:** the champions from your pool the opponent
  is most likely to ban next game (their ban tendency blended with how
  much your team values the champion, lockout applied), each with a
  suggested alternative to prepare — same role tag when one exists.
- **Comp by game phase (proxy):** after the draft, both comps are
  compared across short (<30 min), mid (30–35 min) and long (>35 min)
  games using each champion's 2025 win rate in that game-length bucket,
  smoothed toward 50%. The snapshot has no in-game timeline, so game
  length stands in for phase — a lean, not a measurement, and labelled
  as such in the UI.

## Coach board features

- **Opponent scout** — record, win rate, blue/red side splits, recent form, roster by role, most-played champion pool with win rates, most-banned-against champions, and first-pick tendencies.
- **Draft suggestions** — recommended bans against the scouted team and recommended picks for your team, each with visible evidence (games, win rate, bans) and a deterministic score. No black-box AI claims.
- **Matchup** — head-to-head record and the latest 10 meetings, plus a champion-vs-champion selector showing the W–L record in games where those champions were on opposite teams.
- **Best draft plans** — save the top five plans locally; a plan that makes the leaderboard gets a brief highlight.
- **Print / export** — `Print / Export` calls `window.print()`, with a dedicated print stylesheet for saving a clean board as PDF.
- **Responsive** dark esports layout, down to phone widths.
- Champion icons come from Riot Data Dragon 16.23.1 and hide themselves if an icon fails to load.

Defaults to `T1` when present in the dataset, otherwise the first team alphabetically; the opponent defaults to a neighbouring major team.

## Draft Duel (the game)

- **90 seconds**, rounds alternate **BAN** (best ban against the opponent)
  and **PICK** (best pick for your team) between teams with 40+ games in
  the snapshot.
- Each round deals **4 champions**; tap one or press `1`–`4`. Evidence is
  hidden until you answer, then every card reveals its score and evidence
  (picks, win rate, bans) so the booth crowd learns why.
- **Points** = `round(100 × your champion score ÷ best score)`, +25 for the
  exact best call, +10 per consecutive best call (streak bonus, max +50).
  Close calls still earn most of the points — no all-or-nothing.
- Finish screen grades the run (S/A/B/C/D); **top-5 leaderboard** persists
  in `localStorage` (`draftboard.duel.v1`), and **Next player** cleanly
  resets name/clock/score for the next booth visitor without touching the
  board. Sessions are seedable/deterministic for testing.

## Model check (holdout validation)

`node ../etl/model_check.mjs` re-runs the validation and regenerates
`model-check.json` plus the `MODEL_CHECK` block shipped in `app.js`, so
the validated coefficients are the ones the board uses. Protocol:
games sorted by date, logistic regression fitted on the first 80%
(1,686 games, walk-forward features so no game sees its own future,
regularisation chosen by chronological cross-validation inside train),
evaluated once on the last 20% (422 games, 2025-08-20 to 2025-11-09)
with aggregates frozen at the split. Result: **62.8% accuracy, Brier
0.229** — better calibrated than a coin flip (50.5% / 0.250), the
blue-side rate (50.5% / 0.251), and the board's previous hand-set
formula (60.7% / 0.258). Picking the higher win-rate team alone scored
65.2% accuracy but a worse Brier (0.236): team strength carries most of
the signal and the draft-score term adds calibration, not raw accuracy.
That limitation is stated in the UI next to the estimate.

## Run

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The page must be served over HTTP because it fetches `dataset.json`; opening `index.html` directly from disk will show the load error panel instead.

## Scoring

Both scores are computed from the snapshot only. Ties break by games played, then champion name. Champions with **3+ games** are eligible; if none qualify, every champion with at least one game is considered. These are prioritization aids, not predictions.

**Ban score** (against the scouted team):

```text
100 × (0.50 × pickRate + 0.30 × winRate + 0.20 × banRate)
```

- `pickRate` = champion games ÷ team games
- `winRate` = champion wins ÷ champion games
- `banRate` = times opponents banned that champion against this team ÷ team games

**Pick score** (for our team):

```text
100 × (0.55 × pickRate + 0.35 × winRate − 0.10 × opponentBanRate)
```

- `pickRate` / `winRate` as above, for our team
- `opponentBanRate` = opponent bans of that champion ÷ opponent games

The same formulas are shown in the page footer.

## Data

`dataset.json` is a **2025 season snapshot** (not live data) with:

- 2,108 games across LCK, LPL, LEC, LTA North, LTA Regional Championship, First Stand, MSI, and Worlds
- 56 teams and 336 players
- 173 champion ids mapped to display names

Each game includes date, league, patch, blue/red teams, winner, picks, and bans. Team records include overall and per-side win rates, recent form, champion pick records, bans by/against, first-pick counts, and rosters.

## Tests

```bash
node --check app.js
node tests.mjs
```

`app.js` guards its browser boot code, so Node can `require` it and test the pure helpers — scoring (`computeBanSuggestions`, `computePickSuggestions`), matchups, both leaderboards, the full Draft Duel session engine (`createDraftDuel`, `answerDraftDuel`, `tickDraftDuel`, `pointsForChoice`), and the Fearless series engine (`createFearlessSeries`, `fearlessSuggestions`, `playFearlessChoice`, `simulateFearlessGame`, `nextFearlessGame`, `resetFearlessSeries`).

## Attribution

Match data from [Leaguepedia](https://lol.fandom.com), licensed [CC-BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Champion icons and names from Riot Data Dragon 16.23.1.

DraftBoard isn’t endorsed by Riot Games. League of Legends and Riot Games are trademarks of Riot Games, Inc.
