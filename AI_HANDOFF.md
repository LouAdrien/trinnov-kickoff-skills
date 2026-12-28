# AI handoff

## Read First
- Public repo (Lou's choice, 2026-12-28, for now) for the skills of the 14 January 2027 kickoff workshops. All user-facing text is plain French for non-technical readers; the participant skill also answers in English.
- Lou asked for functional versions on 2026-12-28. Tables and groups already exist: there is no skill for that.
- Never commit participant names, form answers, keys, Google Sheet or Drive links, or `config.json`. The FigJam board link stays in on purpose (Lou, 2026-12-28). Everything here is visible to anyone.
- Work goes straight to `main` (Lou's choice).

## Active Workstreams Index
| Workstream | Status | Last touched | Specs | Next action |
|---|---|---|---|---|
| Kickoff skills | v0.4 written, tested on fake data only | 2026-12-28 | [Spec (Notion, source of truth)](https://app.notion.com/p/442013577ca68181aaccdadd753edacb), [TESTS.md](TESTS.md) | Run the real tests in a Drive test folder |

## Workstreams
### Kickoff skills
- One source per skill in `skills/`; `scripts/construire.py` builds **one plugin with the six skills** and injects the links plus the shared rule from `partage/`. Real links go to `dist/` (ignored). `--public` writes the zip to `telecharger/` and the same content to `plugin/`, which `.claude-plugin/marketplace.json` points to. Rebuild after any skill change and bump `VERSION`; a test fails if they drift.
- Rows are added only by `kickoff.gs`: Claude drops one JSON file per request in the Drive folder `Demandes`, and `traiterDemandes` (every minute, document lock, idempotent by key) appends the row, gives the number and creates the project folder. A bad request gets a `REFUS - …` file.
- `config-kickoff.json`, written by the script in the kickoff folder, lets the public plugin find the Sheet without any link in this repo.
- Column names and allowed values live in `kickoff.gs`, `partage/ajouter-une-ligne.md` and `recuperer.py`. `tests/test_skills.py` fails if they drift.
- Verified: automatic tests (including eight real parallel processes running the script against a fake Google on disk), gallery and PDF rendering, QR decoding, board filling on two fictional tables.
- Not verified: installing the plugin in the Claude app by zip or marketplace (steps in README come from Claude's help pages, read 2026-12-28), real Google Sheets and Drive connectors, Apps Script on a Trinnov account (including re-reading real result Docs), Tally forms, reading votes on the real board, stable Drive link for the gallery, a brand-new Claude account.
- Blockers: Google Sheets connector to enable, Figma Full seat (the free plan stops at 20 calls a month, already reached), location of the table list.
- Board cleanup: test zones "Table 9" and "Table 10" and two stray links remain on the board.

## Recent Session Log
- 2026-12-28: repo created, then six skills, tests and test procedures written, install steps clarified, pushed to `main`, repo made public. Then v0.2: result sheet moved to its own Google Doc. Then v0.3: proactive first reply, silent save checks, folder link for captures, spec links moved to Notion. Then v0.4: rows added by a locked script, single plugin installable by zip or marketplace.

## Decisions And Assumptions
- 2026-12-28 (Lou, replaces the earlier "result in the project row only"): the result sheet is a separate Google Doc, `P007 - fiche résultat`, easier to reread and correct. The Doc is the reference. The skill also copies the answers into the project row, and `kickoff.gs` re-reads the Docs every 10 minutes, so corrections reach the gallery. Participants still need two connectors only.
- The left column of the result table is what the script matches (French or English): `fiches.md` and `FICHE_RESULTAT` in `kickoff.gs` must stay aligned; a test checks it. An empty Doc cell is filled from the Sheet; an unknown choice leaves the Sheet value untouched.
- 2026-12-28 (Lou, for v0): Claude gives the project folder link and the pair drags its captures in. No upload by Claude: the Drive connector only takes base64 text inside the call.
- 2026-12-28 (Lou): the participant skill is a personal workshop facilitator. Its first reply always helps, even to a bare "hello", and it picks up the thread when a message is vague. It checks what it saved by itself, never through the participant.
- A bare "hello" may not trigger a skill by itself. README proposes a shared Claude project with one instruction as the reliable entry point; not tried yet.
- 2026-12-28 (Lou): concurrency is handled by a script, not by skill instructions. Requests go through a Drive folder because a normal Claude chat cannot call a web app without an admin opening network access. Expected delay: one to two minutes. The one-minute trigger needs a Google Workspace account (daily trigger quota).
- 2026-12-28 (Lou): install one plugin with all skills, by zip or by marketplace from this repo. Organisation-wide GitHub sync refuses public repos, so an admin must use the zip.
- 2026-12-28: the gallery pipeline runs without AI or connectors on the day.

## Handoff Prompt
Read the spec and TESTS.md, run the automatic tests, then continue with the first real test that is still open.
