# JetBrains step — exact steps for Abdo (login blocker, 2026-12-09)

Junie CLI 26.9.7 is installed on the VM (`~/workspace/.npm-global/bin/junie`).
It cannot run a task yet: `Cannot find authorization. Please authenticate before running Junie.`
The licenses are redeemed, but Junie needs your JetBrains account sign-in / API key — only you can do that.

## Option A — API key (fastest, ~2 min)
1. Open https://junie.jetbrains.com/cli and sign in with adamlawcce@gmail.com (the account with the redeemed All Products Pack + AI Ultimate).
2. Generate an API key there.
3. Give it to Mica through the secure card (never paste it in chat), or run on the VM yourself:
   `export JUNIE_API_KEY=<key>`
4. Then Mica runs the real task:
   `cd ~/workspace/cloud9-jetbrains/app && junie "Improve DraftBoard: <task>. Run node tests.mjs and log the work in AI_SHOWCASE.md"`

## Option B — interactive sign-in
1. In a terminal on the VM: `~/workspace/.npm-global/bin/junie`
2. Follow the sign-in prompt (browser login with adamlawcce@gmail.com).
3. Give Junie the task in `AI_SHOWCASE.md` / `.junie/AGENTS.md`, let it edit + run tests.
4. Screenshot the Junie session for the submission evidence.

## First real task to give Junie (ready to paste)
> Review app.js for bugs and improve the scout board: add a "last 10 games" form sparkline or W/L chips for the selected opponent using dataset.json, keep suggestions deterministic and evidence-backed, add a test in tests.mjs, run `node --check app.js && node tests.mjs`, and log this task in AI_SHOWCASE.md with files touched and today's date.

Prepared already (not JetBrains usage, just config): `.junie/AGENTS.md` guidelines, `.idea/` WebStorm module files.
