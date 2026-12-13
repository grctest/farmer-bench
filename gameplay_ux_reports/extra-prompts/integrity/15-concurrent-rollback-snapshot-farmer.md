# Concurrent-rollback snapshot farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/15-concurrent-rollback-snapshot-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the dashboard has session cards, resume/branch restore and a run transcript, but there is no batch snapshot/rollback surface, no seam checklist, no strike or lock counters and no transcript diff, and two sessions are two separate run stores rather than two writers on one farm.

## What the prompt asks for

- **Disclose the risk before calls:** session limits, failing-batch risk and the seams a snapshot covers are visible before calls are issued.
- **Restore every seam:** identity, round and reflection counters, failure counts, locked calls, idempotency envelopes, transcript length, grid state and the store checkpoint.
- **Keep the lock:** failure counts and locked calls stay monotonic so a 3-strike lock survives a restore.
- **Copy, don't alias:** the grid is deep-copied and the rollup cache is cleared on restore.
- **Keep the transcript:** no line is lost or duplicated by the rollback.
- **Show evidence:** restored state equals the pre-batch snapshot except for intentional monotonic counters.
- **Guided Farm / evidence view:** Session Console on Runs > Sessions, a seam checklist, a rollback result and Integrity-desk rollback evidence.
- **Manual:** a brief read-only session table. **AI cockpit:** two session rows with batch status and rollback result.
- **Core loop:** notice two sessions -> start or observe a batch -> confirm after preview -> see one fail with "Rolled back 9 of 9 seams. Strikes 2 of 3 kept." -> compare snapshots or export evidence.
- **Screens:** session cards (id, calls used/limit, strikes, lock state), seam checklist, rollback result, monotonic counter row, transcript diff, empty state.
- **Warnings:** "Grid was aliased, not copied." is a red finding with the field path; a skipped seam, a counter that went backwards or a lost transcript line is never hidden.
- **Failure and recovery:** a failed batch says the farm is at the pre-batch state; an unavailable snapshot is shown as unavailable, never restored; the failure stays in the transcript and the other session continues if it holds the lock.
- **Accessibility:** keyboard seam checklist, tabular counters, restored/skipped as icon + word, text-first transcript diff, static rollback under reduced motion, plain words before jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Session cards with id and status | partial | partial | partial | `session-list.tsx:38-61` lists status, participant, day/phase, practice and resumable; `SessionView` has no calls-used, strike or lock fields (`protocol.ts:572-599`) |
| Calls used and limit per session | no | no | no | Only the per-turn `roundBudget` exists (`protocol.ts:1214-1218`); no session-level call counter |
| Strikes and lock state | no | no | no | No strike counter exists in `src/_elysia/app/src`; the only cross-session guard is `acquireRunLock` in restore (`manager.ts:1504-1541`) |
| Two concurrent sessions side by side | partial | partial | partial | `SessionList` is a flat list (`session-list.tsx:38-61`); the server allows four active sessions (`serve.ts:115`, `manager.ts:1185-1186`) |
| Snapshot taken before a batch | no | no | no | Snapshots are written per phase, not per batch (`manager.ts:1018`, `:1220-1221`, `snapshotMode: 'phase'`) |
| Rollback after a failed batch | no | no | no | No restore-on-failure path exists; restore is only used by `resume` and `branch` (`manager.ts:1294-1305`, `:1504-1541`) |
| Seam checklist with restored/skipped | no | no | no | No rollback projection in `protocol.ts`; the Integrity desk reconciles finance chains instead (`integrity-desk.tsx:190-273`) |
| Monotonic counter row (strikes, locked calls) | no | no | no | Counters are not part of the session state or views |
| Transcript viewer | partial | partial | partial | History desk has a paged transcript tab (`history-desk.tsx:44-140`); run detail has replay/timeline/report/transcript tabs (`RunDetail.tsx:35-41`) |
| Transcript diff (lost/duplicated lines) | no | no | no | The transcript lists entries; nothing compares two points (`history-desk.tsx:63-124`) |
| Compare snapshots | no | no | partial | `/compare` compares two whole runs (`CompareScreen.tsx:39-48`), not two points inside one session |
| Export rollback evidence | no | no | no | No export action on any desk |
| Empty state | partial | partial | partial | "No sessions yet." (`session-list.tsx:35-36`); "No transcript entries yet." (`history-desk.tsx:83-84`) |
| Failure stays on record | partial | partial | partial | A failed session keeps its status and inbox entries (`manager.ts:1049-1078`); no rollback finding is recorded |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- `SessionView` cannot express the console: it has no calls used, call limit, strikes, strike limit, lock holder or batch status (`protocol.ts:572-599`), so a session card can never say more than status, day and phase.
- There is no "Session Console" screen. Runs > Sessions renders a flat `SessionList` (`session-list.tsx:13-67`) and a detail view per session; nothing pairs two sessions or shows contention.
- The concurrency story does not match the architecture: each human session is its own run directory and store (`manager.ts:1195-1235`), so two sessions are two farms, not two hands on one live farm. The only shared resource is the data directory and the run lock.
- No snapshot is taken before a batch and none is restored after a tool failure. A failed call returns `TOOL_FAILED` in `TurnResultView` (`manager.ts:914-932`) and the turn simply ends.
- There is no failure probe, no practice-only forced failure, and no way to see a rollback without inducing a real crash.
- The seam checklist, the monotonic counter row and the transcript diff have no data source in `protocol.ts` or the routes; the Integrity desk is a finance-chain view, not rollback evidence (`integrity-desk.tsx:244-273`).
- `TurnQueue` guards one pending turn per session with a raw `TURN_CONFLICT` message (`turn-queue.ts:37-43`); `language.ts` has no copy for it (`language.ts:4-31`).
- The prompt's own "9 of 9 seams" does not match its eight-item seam list, and no UI can honestly show a denominator it cannot enumerate.

## Proposed UX

- **Session Console (Runs > Sessions, detail pane):** two session cards side by side. Each card: participant and mode badge, run id (short), calls used / limit with a small bar, strikes `n of 3` (or "no strike system" honestly), lock state ("holds the run lock" / "waiting for the lock"), and batch state ("batch in progress, call 3 of 6").
- **Batch panel:** calls staged in a list, a preview line "Snapshot 8 seams now; a failure puts them all back", and the rollback plan (what is restored, what is intentionally kept). Primary button "Start batch", secondary "Preview".
- **Fail probe:** a clearly labelled "Test failure" control available only in practice runs; it asks for a call index and states that it will fail the batch on purpose.
- **Rollback result card:** the headline "Rolled back 8 of 8 seams. Strikes 1 -> 2 kept." with an exception list when anything is skipped. Never a bare green check.
- **Seam checklist:** one row per seam - identity, round counter, reflection counter, failure counts, locked calls, idempotency envelopes, transcript length, grid, store checkpoint - each with an icon and the words Restored / Skipped / Unavailable. Enter opens a before/after drawer with field paths.
- **Monotonic counter row:** a small table `Before | After | Expected` for strikes and locked calls, with a "kept" badge; any decrease renders as a red finding, not a silent pass.
- **Transcript diff:** line-numbered list of lost and duplicated lines with the final length against the transcript limit; a "copy" action for the finding.
- **Compare snapshots:** pick two points in the same session (pre-batch, post-rollback) and show a field-by-field diff grouped by seam.
- **Export evidence:** an "Export rollback evidence" action on the Integrity desk producing a stamped, copyable text report for the season.
- **Empty state:** "No concurrent sessions yet. Start a second session to see the console."
- **Primary flow:** open the console -> read both cards and the lock -> stage a batch -> read the preview -> start -> watch one batch fail -> read the result and checklist -> compare or export.

## Data and server needs

- Extend `SessionView` (`protocol.ts:572-599`) with `callsUsed`, `callLimit`, `strikes`, `strikeLimit`, `lockHolder?: string`, `batchStatus` and `batchCallIndex`.
- Add a rollback evidence projection: `seams: { name, before, after, outcome: 'restored' | 'skipped' | 'unavailable', fieldPath? }[]`, `counters: { name, before, after, expected }[]`, `transcript: { lost, duplicated, length, limit }[]`.
- Routes: `GET /sessions/:id/rollback` (latest), `GET /sessions/:id/snapshots` (points), `GET /sessions/:id/snapshots/compare?from&to`, `POST /sessions/:id/batch` (start), `POST /sessions/:id/batch/fail-probe` (practice only), `GET /sessions/:id/rollback/export`.
- Take the pre-batch snapshot in the session manager and restore it on a failed batch, recording the seam outcomes; publish only what the engine can prove (`manager.ts:1018` is the current snapshot point).
- Map `TURN_CONFLICT` and `SESSION_LIMIT` to plain copy in `language.ts`.
- Keep seed/provider redaction unchanged; the evidence report must not print a seed.

## Accessibility

- The seam checklist is a real list of buttons with `aria-expanded` drawers; Enter and Space open a seam, Escape closes it.
- Restored, skipped and unavailable are each an icon plus a word, never colour alone; the counter row uses `tabular-nums`.
- The transcript diff is text-first with line numbers and a spoken summary ("2 lines lost, 0 duplicated").
- The rollback result is an `aria-live="polite"` status; the console is never assertive for routine updates.
- Reduced motion: the rollback is a static checklist, never a spinning recovery; `global.css:216-227` already disables the rise/pulse/stamp animations.
- Plain copy first: "put back", "kept", "not put back"; "restore" and "monotonic" appear only in the drawer.

## Player mental model and learnability

- **Prerequisites:** the student knows a batch can fail halfway and that a snapshot can put things back.
- **Likely misconception:** rollback means nothing happened. The strike row must show what is intentionally kept.
- **First success:** a practice rollback where all seams are restored and the strike count visibly stays or rises.
- **Teaching order:** sessions -> batch -> failure -> seams -> counters -> transcript.
- **Safe practice:** the labelled failure probe on a practice run, with no scoring effect.

## Usability risks

- **A half-posted row survives the restore** - prevention: the N of N headline plus the full checklist; recovery: compare the pre and post snapshots and file the finding.
- **A strike is rolled back** - prevention: the monotonic counter row with an expected value; recovery: a finding card that keeps both values.
- **Grid aliasing leaks state between sessions** - prevention: a deep-copy check shown as its own seam; recovery: the field path in the finding.
- **Trust risk: a "restored" badge that skips a seam** - prevention: the badge is only shown when every enumerated seam is restored; recovery: opening the skipped seam shows before/after and the reason.

## Emotional experience and pacing

- **Before:** alert - two sessions writing at once reads as risk, and the lock line tells the player who is exposed.
- **During:** tense attention on the failing batch, with the checklist filling in one seam at a time.
- **After:** steady when every seam is back and the counters are explained.
- **Peak and ending:** the peak is the rollback result; the ending is a clean evidence bundle with no skipped seam and no unexplained counter.

## Juice and feedback moments

- **Rollback completes** (level 2): the seam checklist closes with N of N and the result card settles; reduced motion: static list; sound: one low note, opt-in.
- **Strike kept** (level 1): the counter row holds its value with a "kept" badge; reduced motion: same; sound: none.
- **Evidence bundle clean** (level 3): a stamped report with the season and the seam count; reduced motion: static stamp; sound: quiet completion, opt-in.

## Open questions

- Should players ever run two sessions, or is this an operator-only console?
- How much seam detail is useful before the checklist becomes noise - is one drawer per seam enough?
- What is the right strike policy across two sessions: shared or per session?
- Which seams can the engine actually enumerate today, so the denominator is honest?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A failing batch restores every seam the checklist enumerates, and the count comes from that list.
- [ ] Failure counts and locked calls never decrease across a restore.
- [ ] The grid is deep-copied and the rollup cache is cleared.
- [ ] Transcript lines are neither lost nor duplicated, and the diff proves it.
- [ ] A skipped seam is shown as a finding, not as restored.

## Core dependencies (out of scope)

- Session snapshot and restore, semaphore ordering and invariant checks are engine authority; the UI only displays seam outcomes.
- Transcript trimming limits are engine-owned; the diff compares against them rather than choosing its own.
- Strike counters and lockout policy do not exist yet in the session engine; the UI must not invent them.
- If a seam's before or after value is not published, the checklist keeps an honest unavailable state.
