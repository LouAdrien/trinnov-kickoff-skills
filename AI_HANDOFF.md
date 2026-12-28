# AI handoff

## Read First
- Public repo (Lou's choice, 2026-12-28, for now) for the skills of the 14 January 2027 kickoff workshops. All user-facing text is plain French for non-technical readers; the participant skill also answers in English.
- Lou asked for functional versions on 2026-12-28. Tables and groups already exist: there is no skill for that.
- Never commit participant names, form answers, keys, Google Sheet or Drive links, or `config.json`. The FigJam board link stays in on purpose (Lou, 2026-12-28). Everything here is visible to anyone.
- Work goes straight to `main` (Lou's choice).

## Active Workstreams Index
| Workstream | Status | Last touched | Specs | Next action |
|---|---|---|---|---|
| Kickoff skills | v0.5.3; real Sheet and folders created, participants filled, no project yet | 2026-12-28 | [Spec (Notion, source of truth)](https://app.notion.com/p/442013577ca68181aaccdadd753edacb), [TESTS.md](TESTS.md) | Try real adds on a separate copy of the Sheet, then run the Apps Script once |

## Workstreams
### Kickoff skills
- One folder, `skills/`, is both what we edit and what Claude installs: the repo root is the plugin (`.claude-plugin/plugin.json` holds the name and version, `marketplace.json` points to `./`). The shared rule `ajouter-une-ligne.md` is edited in `kickoff-atelier`; `scripts/construire.py` copies it to three other skills, copies `config.exemple.json` into the three skills that need links, and rebuilds the public zip in `telecharger/`. With a local `config.json`, it also writes a zip with the real links to `dist/` (ignored); real links are never written in `skills/`. After any change: bump the version, run the script; tests fail if files drift.
- Rows are added by Claude in **one** `update_spreadsheet` call: `insertDimension` at row 2 of an intake tab (`Nouveaux projets`, `Nouveaux sujets`, or `Remontées` directly) plus `updateCells` on that new row. It never targets an existing row, so nothing can be overwritten. Never split the two requests and never use `appendCells`.
- Newest rows are on top of the intake tabs. Formulas in `Projets` and `Sujets` count from the bottom, so a row's number depends only on what came before it and never changes. All later edits go to `Projets` / `Sujets`, where rows do not move; writing there replaces the formula of that cell, on purpose.
- Claude creates the project folder itself (Drive `create_file`, folder type), once it has read the number.
- `config-kickoff.json`, written by the script in the kickoff folder, lets the public plugin find the Sheet without any link in this repo.
- Column names and allowed values live in `kickoff.gs`, the shared rule `ajouter-une-ligne.md` and `recuperer.py`. `tests/test_skills.py` fails if they drift.
- Verified: automatic tests (the exact JSON call from the shared rule and the real formulas, computed by a small evaluator in `tests/aide/`, with adds in random order), gallery and PDF rendering, QR decoding, board filling on two fictional tables.
- Real base created 2026-12-28 in Lou's Trinnov Drive, through the connectors, with the same tabs, formulas, choices and folders as `installer` (links are not in this repo; `config-kickoff.json` is in the Drive folder). Google Sheets in French accepts the formulas; the config file is found and read. Lou wants no test data in the real files: test on a separate copy.
- Participants tab filled 2026-12-28 from Lou's list (62 people, 8 tables). First names only, plus the initial of the last name when a first name is shared; the Tally import matches a first name, an initial or a full name, and leaves the table empty when in doubt. The source list already assigns pairs A, B and C and marks nobody as R&D support: the skills still assume pairs are formed after the vote, decision pending with Lou.
- `installer` should be safe to run on that Sheet: it checks the headers and skips formulas already there. The 10-minute background work does not run until someone pastes and authorizes it.
- Not verified: installing the plugin in the Claude app by zip or marketplace (steps in README come from Claude's help pages, read 2026-12-28), a real row add and simultaneous adds in a real Google Sheet, access from several accounts, Apps Script on a Trinnov account (including re-reading real result Docs), Tally forms, reading votes on the real board, stable Drive link for the gallery, a brand-new Claude account.
- Drive and Sheets connectors can be linked to two different Google accounts (happened to Lou): Sheets then says "not found". The shared rule and README now cover it.
- Blockers: Figma Full seat (the free plan stops at 20 calls a month, already reached).
- Board cleanup: test zones "Table 9" and "Table 10" and two stray links remain on the board.

## Recent Session Log
- 2026-12-28: repo created, then six skills, tests and test procedures written, install steps clarified, pushed to `main`, repo made public. Then v0.2: result sheet moved to its own Google Doc. Then v0.3: proactive first reply, silent save checks, folder link for captures, spec links moved to Notion. Then v0.4: rows added by a locked script, single plugin installable by zip or marketplace. Then v0.5: request queue replaced by a direct write plus a formula. Then v0.5.1: real Sheet and folders created, same-account advice added. Then v0.5.2: shared first names handled, third language choice. Then v0.5.3: `plugin/` and `partage/` removed at Lou's request, only `skills/` remains. Then v0.5.4: the participant skill no longer recites data rules (Lou); the facilitator says them at 11:00, and captures are still checked by a person before the gallery. Same version: ambitious topics are accepted whole (Lou): the skill never says a topic is too big and never offers a smaller piece; "what we leave out" became "how far we want to go". Then v0.5.5: local apps start from a tested template in `skills/kickoff-atelier/assets/modele-app/` (Vite, React, TanStack Start server functions, PGlite as an embedded Postgres, exact versions and lockfile). No Docker, no Postgres install, only Node 22.12+. No visual identity on purpose (Lou). Then v0.5.6 (Lou: the skill must help install Node): `references/installer-node.md` installs a pinned, checksum-verified Node in the user's home folder without admin rights, and `scripts/preparer-app.mjs` copies the template, installs packages and writes `.claude/launch.json`. Tried on macOS with no Node in the PATH; the PowerShell block has never been run, Windows still to try.

## Decisions And Assumptions
- 2026-12-28 (Lou, replaces the earlier "result in the project row only"): the result sheet is a separate Google Doc, `P007 - fiche résultat`, easier to reread and correct. The Doc is the reference. The skill also copies the answers into the project row, and `kickoff.gs` re-reads the Docs every 10 minutes, so corrections reach the gallery. Participants still need two connectors only.
- The left column of the result table is what the script matches (French or English): `fiches.md` and `FICHE_RESULTAT` in `kickoff.gs` must stay aligned; a test checks it. An empty Doc cell is filled from the Sheet; an unknown choice leaves the Sheet value untouched.
- 2026-12-28 (Lou, for v0): Claude gives the project folder link and the pair drags its captures in. No upload by Claude: the Drive connector only takes base64 text inside the call.
- 2026-12-28 (Lou): the participant skill is a personal workshop facilitator. Its first reply always helps, even to a bare "hello", and it picks up the thread when a message is vague. It checks what it saved by itself, never through the participant.
- A bare "hello" may not trigger a skill by itself. README proposes a shared Claude project with one instruction as the reliable entry point; not tried yet.
- 2026-12-28 (Lou, replaces the request queue of v0.4): direct write plus a formula for the number, no waiting. `kickoff.gs` stays for background work every 10 minutes only (Tally import, result Docs, data copy). Google documents that one batch is applied together, but gives no precise promise for many simultaneous writers: Claude always re-reads its key, and a real test is still needed.
- The Tally import inserts then fills in two steps, so it stops at 11:05 on the 14th, before tables add their own topics.
- 2026-12-28 (Lou): install one plugin with all skills, by zip or by marketplace from this repo. Organisation-wide GitHub sync refuses public repos, so an admin must use the zip.
- 2026-12-28: the gallery pipeline runs without AI or connectors on the day.

## Handoff Prompt
Read the spec and TESTS.md, run the automatic tests, then continue with the first real test that is still open.
