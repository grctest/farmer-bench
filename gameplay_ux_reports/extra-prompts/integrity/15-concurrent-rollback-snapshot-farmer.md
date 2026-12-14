# Concurrent-rollback snapshot farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/15-concurrent-rollback-snapshot-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the History desk's Rollback tab now shows committed snapshots, a nine-seam checklist with live per-seam evidence and a live guard-counter list, but no seam publishes a before/after pair, there is no rollback finding or transcript diff, and two sessions remain two run stores rather than two writers on one farm.

## What the prompt asks for

- **Disclose the risk before calls:** session limits, failing-batch risk and the seams a snapshot covers are visible before calls are issued.
- **Restore every seam:** identity, round and reflection counters, failure counts, locked calls, idempotency envelopes, transcript length, grid state and the store checkpoint.
- **Keep the lock:** failure counts and locked calls stay monotonic so the 3-strike lock survives a restore.
- **Copy, don't alias:** the grid is deep-copied and the rollup cache is cleared on restore.
- **Keep the transcript:** no line is lost or duplicated by the rollback.
- **Show evidence:** restored state equals the pre-batch snapshot except for intentional monotonic counters.
- **Surfaces:** the Runs page's Session Console, seam checklist, rollback result and Integrity-desk rollback evidence (Guided Farm); a brief read-only session table (Manual); two session rows with batch status and rollback result (AI cockpit).
- **Core loop:** notice two sessions -> start or observe a batch -> confirm after the preview -> see one fail with "Rolled back 9 of 9 seams. Strikes 2 of 3 kept." -> compare snapshots or export evidence.
- **Screens:** session cards (id, calls used/limit, strikes, lock), seam checklist, rollback result, monotonic counter row, transcript diff, empty state.
- **Never hide** a skipped seam, a counter that went backwards or a lost transcript line; an unavailable snapshot is shown as unavailable, never restored.
- **Accessibility:** keyboard seam checklist, tabular counters, restored/skipped as icon + word, text-first diff, static rollback under reduced motion, plain words before jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Session cards with id and status | partial | partial | no | `session-list.tsx:38-61` lists status, participant, day/phase, practice, resumable; `SessionView` (`protocol.ts:851-885`); `/ai` lists job logs only (`AIScreen.tsx:74-101`) |
| Calls used/limit, strikes, lock state per session | no | no | no | Only per-turn `roundBudget` (`protocol.ts:3995-3999`) and per-tool guard locks (`protocol.ts:3925-3937`); no strike limit |
| Two concurrent sessions side by side | partial | partial | no | Flat `SessionList` (`session-list.tsx:13-67`); up to four active sessions (`serve.ts:115`, `manager.ts:1329-1331`) |
| Committed snapshot drawer | partial | no | no | History > Rollback (`history-desk.tsx:443-509`); also Runs > Run detail Records (`RunDetail.tsx:839-875`) |
| Seam checklist with restored/skipped | partial | no | no | `history-desk.tsx:621-644` - evidence only, never "restored" |
| Monotonic counter row (before/after/expected) | partial | no | no | Live guards only (`history-desk.tsx:512-553`, `:645-648`) |
| Rollback result (N of N) | no | no | no | No rollback finding is recorded (`history-desk.tsx:649-659`) |
| Transcript diff (lost/duplicated lines) | no | no | no | Current length only; `TranscriptView` has no limit or second point (`protocol.ts:498-504`) |
| Compare two points in one session | no | no | no | Compare is whole-run (`CompareScreen.tsx:47-51`) |
| Export rollback evidence | no | no | no | Run report JSON download exists (`evidence-card.tsx:500-516`); no rollback export |
| Empty state | partial | partial | no | "No sessions yet." (`session-list.tsx:36`); "No committed snapshots yet." (`history-desk.tsx:467-470`); the concurrent-session copy is absent |
| Failure stays on record | partial | partial | no | The receipt shows a rolled-back line if the wire sends it (`journal-panel.tsx:209-236`); nothing sets it (`dispatcher.ts:369-370`) |
| Fail probe / seam preview | no | no | no | Call preview exists (`sessions.ts:120-133`); no batch or seam preview |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. The Rollback panel itself has six component tests (`history-rollback.test.ts:114-183`).

## Gaps

- Every seam shows one live value, never a before/after pair: `seamEvidence` returns a single string (`history-desk.tsx:402-440`), and the panel says so (`:638-643`).
- Nothing restores in production: `restoreSessionMutable` (`session-snapshot.ts:102-160`) is re-exported (`dispatcher.ts:108-112`) but its only caller is a contract test (`tests/unit/zz-todo-v3-contracts.test.ts:255`); `invokeBatch` snapshots at `dispatcher.ts:1774` and never restores it.
- `rolledBack` and `failedIndex` are declared (`dispatcher.ts:369-370`) but no engine code sets them; the receipt (`journal-panel.tsx:209-236`) and the divergence card (`integrity-desk.tsx:1039-1100`) can only show what the wire sends.
- No transcript diff: `TranscriptView` publishes the page, `total` and provider turns (`protocol.ts:498-504`); no limit and no second point (`history-desk.tsx:651-658`).
- Guards are not strikes: per-tool failures are the max over argument keys (`observation.ts:4267-4270`), the header sums them (`history-desk.tsx:523-524`), and no strike limit exists; the clearing phase is simply the next phase (`observation.ts:4265`).
- Grid, reflection counter and idempotency envelopes fall through to "not published" (`history-desk.tsx:437-438`).
- Concurrency is two farms: each session opens its own run (`manager.ts:1341-1367`); the only shared resource is the run lock (`manager.ts:1653`), as the panel states (`history-desk.tsx:576-580`).
- The seam list is static badges, not keyboard drawers (`history-desk.tsx:623-636`).
- `TURN_CONFLICT` (`turn-queue.ts:33-45`) and `SESSION_LIMIT` (`manager.ts:1329-1331`) have no plain copy in `language.ts` (`:3-371`).
- No failure probe and no batch preview that says how many seams would be snapshotted.
- The snapshot drawer is capped at 50 rows (`runs.ts:73`, `:721-732`) and says so (`history-desk.tsx:492-495`), but nothing links a row to its state.

## Proposed UX

- **Where it lives:** keep the Rollback tab in Farm Office > History (`office-dialog.tsx:228`, `history-desk.tsx:31`) and reuse the same panel on Runs > Run detail so play and evidence tell one story.
- **Session strip:** two cards side by side - participant, mode badge, run ref, calls used/limit with a bar, strikes `n of 3` (or "no strike system" honestly), lock holder, batch state ("batch in progress, call 3 of 6").
- **Snapshot points:** each committed snapshot row becomes a selectable point (radio), "latest" stays marked, and the selected point feeds the checklist.
- **Seam row:** a button with `aria-expanded`; the drawer shows before -> after, outcome Restored / Skipped / Unavailable, the field path and the reason. Never a green check on a row without evidence.
- **Rollback result card:** "Put back 9 of 9 seams. Strikes 1 -> 2 kept." plus a red finding list for anything skipped.
- **Counter table:** `Before | After | Expected` for strikes and locked calls, a "kept" badge, and any decrease as a red finding.
- **Transcript diff:** line-numbered lost and duplicated lines, the final length against the limit, and "copy finding".
- **Fail probe:** practice only, clearly labelled "Test failure", asks for a call index, and states it will fail the batch on purpose.
- **Export:** a stamped, copyable text/JSON rollback bundle for the season.
- **Empty state:** "No concurrent sessions yet. Start a second session to see the console."
- **Primary flow:** open Rollback -> read the session strip -> pick the pre-batch snapshot -> stage or observe a batch -> watch it fail -> read the result -> open each seam -> compare or export.

## Data and server needs

- Extend `SessionView` (`protocol.ts:851-885`) with `callsUsed`, `callLimit`, `strikes`, `strikeLimit`, `lockHolder?`, `batchStatus` and `batchCallIndex`.
- Add a rollback evidence projection: `seams: { name, before, after, outcome: 'restored' | 'skipped' | 'unavailable', fieldPath?, reason? }[]`, `counters: { name, before, after, expected }[]`, `transcript: { lost, duplicated, length, limit }`, `result: { enumerated, restored, failedIndex? }`.
- Routes: `GET /api/runs/:runRef/rollback` (latest), `GET /api/runs/:runRef/snapshots/:seq` (one point), `GET /api/runs/:runRef/transcript-diff?from&to`, `POST /api/sessions/:id/batch/fail-probe` (practice only), `GET /api/runs/:runRef/rollback/export`.
- Wire `restoreSessionMutable` into the failed-batch path and record its outcomes: it already deep-copies the grid (`session-snapshot.ts:54-63`), clears the rollup cache (`:145-147`), keeps guards monotonic (`:122-134`) and truncates to the checkpoint (`:151-158`).
- Publish the transcript limit from the engine (`MAX_TRANSCRIPT_ENTRIES = 5_000`, `limits.ts:17`) instead of choosing one in the UI.
- Map `TURN_CONFLICT` and `SESSION_LIMIT` to plain copy in `language.ts`.
- Keep seed and provider redaction unchanged; the evidence bundle must not print a seed.

## Accessibility

- Seam rows become real buttons with `aria-expanded` drawers; Enter and Space open, Escape closes.
- Outcome is icon + word, never colour alone; counters keep `tabular-nums` (already at `history-desk.tsx:527-544`).
- The result card is `aria-live="polite"`; the counter row is a table with row headers, not badges in a flex list.
- The diff is text-first with line numbers and a spoken summary ("2 lines lost, 0 duplicated").
- Reduced motion: a static checklist; the global block (`global.css:216-227`) already removes rise, pulse and stamp.
- Plain words first: "put back", "kept", "not put back"; "restore" and "monotonic" only in the drawer.

## Player mental model and learnability

- **Prerequisites:** the student knows a batch can fail halfway and a snapshot can put things back; today the tab opens with a paragraph about run stores (`history-desk.tsx:576-580`), which is operator framing.
- **Likely misconception:** "rollback means nothing happened." The counter row must show what is intentionally kept; today it shows live counts and states a restore cannot be checked (`history-desk.tsx:547-550`).
- **First success:** a practice rollback where all nine seams say Restored and the strike count visibly stays or rises.
- **Teaching order:** sessions -> batch -> failure -> seams -> counters -> transcript.
- **Safe practice:** the labelled failure probe on a practice run; branching is already practice-only (`PlayScreen.tsx:473-494`, `manager.ts:1453-1457`) and is the only restore-like action exposed.

## Usability risks

- **A "restored" badge over a skipped seam** - prevention: N of N with the full enumerated list and no green until every row has evidence; recovery: open the row and read before/after.
- **A strike is rolled back** - prevention: `Before | After | Expected` with a kept badge; recovery: a finding card that keeps both values.
- **Grid aliasing leaks between sessions** - prevention: Grid as its own seam row backed by the deep-copy result; recovery: the field path in the finding.
- **Trust risk: nine badges that mostly say "not published" read as noise or as breakage** - prevention: split published from not-published with a one-line reason each; recovery: the existing note explaining per-phase snapshots (`history-desk.tsx:638-643`).

## Emotional experience and pacing

- **Before:** alert - two sessions and a lock line; today the panel shows one session only (`history-desk.tsx:584-615`).
- **During:** tense attention on the failing batch, with the checklist filling row by row.
- **After:** steady when every seam is back and the counters are explained.
- **Peak and ending:** the peak is the rollback result; the ending is a clean evidence bundle with no skipped seam.
- **Remove:** the feeling that "not published" means broken - say unavailable, with the reason.

## Juice and feedback moments

- **Rollback completes** (level 2): the checklist closes with N of N and the result card settles; reduced motion: static list; sound: one low note, opt-in.
- **Strike kept** (level 1): the counter row holds its value with a kept badge; reduced motion: same; sound: none.
- **Evidence bundle clean** (level 3): a stamped report; reduced motion: static stamp; sound: quiet completion, opt-in. Evidence surfaces stay at 0-1 in the juice policy, so the stamp is text-first.

## Open questions

- Should players ever run two sessions, or is this an operator-only view?
- Is a nine-row seam list useful before a restore exists, or does it train players to ignore "not published"?
- What is the right strike policy across two sessions: shared or per session?
- Which seams can the engine enumerate with before/after values once restore is wired?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A failing batch restores every seam the checklist enumerates, and the count comes from that list.
- [ ] Failure counts and locked calls never decrease across a restore (the guard exists at `session-snapshot.ts:122-134`).
- [ ] The grid is deep-copied and the rollup cache is cleared (`session-snapshot.ts:54-63`, `:145-147`).
- [ ] Transcript lines are neither lost nor duplicated, and the diff proves it.
- [ ] A skipped seam is shown as a finding, not as restored; an unavailable value says "unavailable" with a reason.

## Core dependencies (out of scope)

- Session snapshot and restore, semaphore ordering and invariant checks are engine authority; the UI displays the outcomes.
- Transcript trimming limits are engine-owned (`limits.ts:17`); the diff compares against them rather than choosing its own.
- Strike counters and a lockout policy do not exist in the session engine yet; the UI must not invent them.
- Two writers on one farm is an architecture question: today each session is its own run (`manager.ts:1341-1367`), and only the run lock is shared.
