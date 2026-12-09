# AI Showcase

> **Status: placeholder — keep this honest.** This page records what actually happened, not what is planned.

## This slice

DraftBoard (this `index.html` / `styles.css` / `app.js` / `tests.mjs` slice) was built with **Freebuff**.

No JetBrains AI tooling has been used on this project yet, and this document does not claim otherwise.

## JetBrains setup (purchased, not yet used)

JetBrains All Products Pack + AI Ultimate licenses were redeemed on **2026-12-09**.

JetBrains Air, Junie, and WebStorm are intended for the **next** real steps on this project. Until those steps are actually completed with those tools, do not describe this work as JetBrains-assisted.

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

## Evidence log (to fill in as real work happens)

Replace each row with a real artifact once the step is genuinely done. Leave a row blank rather than inventing evidence.

| Step | Tool | File(s) touched | Prompt / instruction used | Screenshot or link | Date |
| --- | --- | --- | --- | --- | --- |
| Initial static board | Freebuff | `index.html`, `styles.css`, `app.js`, `tests.mjs`, `README.md` | Build DraftBoard per `FREEBUFF-PROMPT.md` | _(screenshot to add)_ | 2026-12-09 |
| Next refactor | JetBrains (Air / Junie / WebStorm) | _TBD_ | _TBD_ | _TBD_ | _TBD_ |
| Tests / review pass | JetBrains | _TBD_ | _TBD_ | _TBD_ | _TBD_ |

## Ground rules

- Every claim here must point to a real file, prompt, or screenshot.
- Update the table in the same change that does the work.
- If something was assisted, say which tool and which part; if it was not, say so.
