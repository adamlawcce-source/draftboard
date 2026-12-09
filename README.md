# DraftBoard

A single-page coach board for the 2025 League of Legends season snapshot. No build step, no framework, no external JavaScript libraries — plain HTML, CSS, and vanilla JS working from the bundled `dataset.json`.

## Run

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The page must be served over HTTP because it fetches `dataset.json`; opening `index.html` directly from disk will show the load error panel instead.

## Features

- **Opponent scout** — record, win rate, blue/red side splits, recent form, roster by role, most-played champion pool with win rates, most-banned-against champions, and first-pick tendencies.
- **Draft suggestions** — recommended bans against the scouted team and recommended picks for your team, each with visible evidence (games, win rate, bans) and a deterministic score. No black-box AI claims.
- **Matchup** — head-to-head record and the latest 10 meetings, plus a champion-vs-champion selector showing the W–L record in games where those champions were on opposite teams.
- **Print / export** — `Print / Export` calls `window.print()`, with a dedicated print stylesheet for saving a clean board as PDF.
- **Responsive** dark esports layout, down to phone widths.
- Champion icons come from Riot Data Dragon 16.23.1 and hide themselves if an icon fails to load.

Defaults to `T1` when present in the dataset, otherwise the first team alphabetically; the opponent defaults to a neighbouring major team.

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

`app.js` guards its browser boot code, so Node can `require` it and test the pure helpers (`pct`, `championDisplayName`, `computeBanSuggestions`, `computePickSuggestions`, `headToHead`, `championVsChampion`).

## Attribution

Match data from [Leaguepedia](https://lol.fandom.com), licensed [CC-BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Champion icons and names from Riot Data Dragon 16.23.1.

DraftBoard isn’t endorsed by Riot Games. League of Legends and Riot Games are trademarks of Riot Games, Inc.
