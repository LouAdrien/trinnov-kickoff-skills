# AI handoff

## Read First
- Public repo (Lou's choice, 2026-12-28, for now) for the skills of the 14 January 2027 kickoff workshops. All user-facing text is plain French for non-technical readers; the participant skill also answers in English.
- Lou asked for functional versions on 2026-12-28. Tables and groups already exist: there is no skill for that.
- Never commit participant names, form answers, keys, Google Sheet or Drive links, or `config.json`. The FigJam board link stays in on purpose (Lou, 2026-12-28). Everything here is visible to anyone.
- Work goes straight to `main` (Lou's choice).

## Active Workstreams Index
| Workstream | Status | Last touched | Specs | Next action |
|---|---|---|---|---|
| Kickoff skills | v0.1 written, tested on fake data only | 2026-12-28 | [Spec](https://claude.ai/artifact/ENZ7po5XCM4E48qJn8q2yk), [TESTS.md](TESTS.md) | Run the real tests in a Drive test folder |

## Workstreams
### Kickoff skills
- One source per skill in `skills/`; `scripts/construire.py` builds the zips and injects the links plus the shared rule from `partage/`: real links go to `dist/` (ignored), `--public` writes zips holding only the board link to `telecharger/` (committed). Rebuild `telecharger/` after any skill change; a test fails otherwise.
- Column names and allowed values live in `kickoff.gs`, `partage/ajouter-une-ligne.md` and `recuperer.py`. `tests/test_skills.py` fails if they drift.
- Verified: automatic tests, gallery and PDF rendering, QR decoding, board filling on two fictional tables.
- Not verified: uploading the zips in the Claude app (steps in README come from Claude's help pages, read 2026-12-28), real Google Sheets and Drive connectors, Apps Script on a Trinnov account, Tally forms, reading votes on the real board, stable Drive link for the gallery, a brand-new Claude account.
- Blockers: Google Sheets connector to enable, Figma Full seat (the free plan stops at 20 calls a month, already reached), location of the table list.
- Board cleanup: test zones "Table 9" and "Table 10" and two stray links remain on the board.

## Recent Session Log
- 2026-12-28: repo created, then six skills, tests and test procedures written, install steps clarified, pushed to `main`, repo made public.

## Decisions And Assumptions
- 2026-12-28: one editable source here, plus generated zips for testers who do not use Git.
- 2026-12-28: result sheet stored in the project row, not in a separate Doc, so participants need two connectors only.
- 2026-12-28: captures are dropped into the project folder by the pair; upload through Claude is slow (base64), offered for small images only.
- 2026-12-28: concurrent appends can overwrite each other silently, hence the unique key, re-read and explicit failure message.
- 2026-12-28: the gallery pipeline runs without AI or connectors on the day.

## Handoff Prompt
Read the spec and TESTS.md, run the automatic tests, then continue with the first real test that is still open.
