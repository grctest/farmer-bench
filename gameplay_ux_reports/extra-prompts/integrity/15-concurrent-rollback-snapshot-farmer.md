# Concurrent-rollback snapshot farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/15-concurrent-rollback-snapshot-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a failed batch already tells the player it was rolled back and keeps the failure on the journal witness, and the Rollback tab enumerates the nine seams honestly, but no seam publishes a before/after pair, the strike and locked-call counters are live-only, and the product states outright that two sessions are two farms rather than two writers on one farm.

## What the prompt asks for

- **Disclose the risk:** session limits, failing-batch risk and the seams a snapshot covers are visible before calls are issued.
- **Restore every seam:** identity, round and reflection counters, failure counts, locked calls, idempotency envelopes, transcript length, grid state and the store checkpoint.
- **Keep the lock:** failure counts and locked calls stay monotonic so the 3-strike lock survives a restore.
- **Copy, don't alias:** the grid is deep-copied and the rollup cache is cleared on restore.
- **Keep the transcript:** no line is lost or duplicated by the rollback.
- **Show evidence:** restored state equals the pre-batch snapshot except for intentional monotonic counters.
- **Where it appears:** Guided Farm's Runs > Sessions console, seam checklist, rollback result and Integrity rollback evidence; Manual's read-only session table; the AI cockpit's two session rows.
- **Core loop:** notice two sessions with calls used/limit and strikes -> start or observe a batch -> confirm after the preview -> see "Rolled back 9 of 9 seams. Strikes 2 of 3 kept." -> compare snapshots or export.
- **Controls:** open console, start batch, force a labelled failure probe, inspect seams, compare two points, export evidence, open one seam with Enter.
- **Feedback:** pre-commit snapshot statement, post-commit restored-N-of-N with strikes before -> after, red grid-aliasing finding with field path, receipt kept until dismissed.
- **Never hide:** a seam not restored, a counter that went backwards, or a lost transcript line.
- **Accessibility:** keyboard seam list, tabular counters, restored/skipped as icon + word, text-first diff, static rollback under reduced motion, plain words.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Session limits and batch risk before calls | no | no | no | `SessionList` shows status, participant, day/phase, practice and resumable only (`session-list.tsx:38-61`); `SessionView` carries no calls-used/limit or strikes (`protocol.ts:968-1006`); the 4-session cap is server-only (`manager.ts:1329`, `serve.ts:120`) |
| Two sessions as concurrent writers | no | no | no | The Rollback panel states "Each human session is its own run store, so two sessions are two farms rather than two writers on one farm; a shared-farm batch rollback does not exist to show" (`history-desk.tsx:576-580`) |
| Seam checklist with restored/skipped | partial | partial | partial | `ROLLBACK_SEAMS` lists all nine (`history-desk.tsx:382-393`); `seamEvidence` returns only a live value or "not published" (`history-desk.tsx:402-440`); no outcome word is ever set |
| Rollback result "restored N of N" | no | no | partial | The journal receipt says "Rolled back to the pre-batch state" without a seam count (`journal-panel.tsx:232-238`); the Rollback tab says a diff cannot be shown (`history-desk.tsx:649-659`) |
| Monotonic counter row before/after/expected | partial | no | partial | `GuardCounters` shows live identical failures and locked calls and says "Before and after across a restore: not published" (`history-desk.tsx:511-553`) |
| Transcript diff: lost/duplicated/final length | no | no | no | Only the current total is read from `TranscriptView.total`; the limit and a second point are not published (`history-desk.tsx:649-659`) |
| Grid deep-copy evidence | no | no | no | The `Grid` seam falls through to "not published" (`history-desk.tsx:437-438`); no field path exists in the UI |
| Snapshot list and save cursor | partial | partial | partial | `SnapshotDrawer` lists committed rows newest first (`history-desk.tsx:442-509`); `RunIntegrityView` publishes `saveCursor` and `commitRows` (`protocol.ts:753-770`, `runs.ts:711-775`); also in Run detail (`RunDetail.tsx:780-842`) |
| Compare two snapshot points | no | no | no | No compare surface exists; the drawer is a flat list (`history-desk.tsx:442-509`) |
| Export rollback evidence | partial | partial | partial | Integrity findings can be acknowledged or copied to the clipboard (`integrity-desk.tsx:1288-1306`); no seam report is exportable |
| Failure stays on the record | yes | yes | partial | Journal witness keeps `rolledBack`, `failedIndex`, `stateHashBefore` (`GameScreen.tsx:548-571`); receipt and outcome banner say "Rolled back · call N failed" (`journal-panel.tsx:209-238`, `outcome-banner.tsx:378-383`) |
| Strike count kept across restore | partial | no | partial | Live guards only (`farm-summary.tsx:119-155`, `integrity-desk.tsx:237-279`); no before/after pair exists |
| Lock holder / waiting session | no | no | no | No component names a lock holder; `SessionView` has no lock field (`protocol.ts:968-1006`) |
| Keyboard path into a seam | partial | partial | partial | The seam checklist is a `<ul>` of static badges, not a list of operable rows (`history-desk.tsx:621-637`) |
| Empty state for no concurrent sessions | no | no | no | The panel always renders the single-session evidence; no "start a second session" empty state |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **No Session Console.** Sessions are listed only before a farm is opened (`start-farm-screen.tsx:191` -> `session-list.tsx:13-66`); the Runs page lists persisted runs (`RunsScreen.tsx:75-228`), and the in-game HUD shows one session (`farm-summary.tsx:184-260`). Nothing shows two sessions side by side with calls used, limit, strikes or lock holder.
- **No batch preview.** `ActionDialog` shows a generic server dry-run (`action-dialog.tsx:361-382`, `467-506`) plus "Uses 1 round" (`action-dialog.tsx:294-298`); no preview names the seams to snapshot or the strikes a failure would keep.
- **Seam outcomes are not rendered.** `seamEvidence` maps each seam to a current value or "not published" (`history-desk.tsx:402-440`), and the panel says no seam publishes a before/after pair (`history-desk.tsx:638-643`). A skipped seam can therefore never appear as a finding.
- **Monotonic counters are live-only.** `GuardCounters` prints the current failures and locks (`history-desk.tsx:511-553`); there is no expected value and no arrow from before to after.
- **No transcript diff and no grid finding.** Both are declared impossible in copy (`history-desk.tsx:649-659`), which is honest but leaves the prompt's central evidence unbuilt.
- **The strike meter is generic.** `GuardStrip` and `GuardSummary` show per-tool failure pips and a clearing phase (`farm-summary.tsx:119-155`, `integrity-desk.tsx:237-279`) with no "kept across rollback" claim and no 3-strike wording.
- **The two-session mental model is contradicted by the current architecture.** The Rollback panel explicitly says two sessions are two farms (`history-desk.tsx:576-580`), while the prompt's fantasy is two hands on one farm.
- **Session table is not read-only-brief in Manual.** No table exists in the office History or Runs views with session id, calls, strikes and lock state.

## Proposed UX

- **Session Console (Runs > Sessions, new card):** two session cards side by side, each with the farm name, status, `calls used / limit`, strike dots `n of 3`, lock holder badge and "batch in progress" state. A third card explains the shared-farm rule when only one session exists. Empty state: "No concurrent sessions yet. Start a second session to see the console."
- **Batch preview (inside the console):** before Start is enabled, a short deal: calls to issue, the nine seams that will be snapshotted, the phase cap on calls, and "A failure keeps your strikes and locked calls."
- **Failure probe (practice only):** a visibly labelled test control that fails at a chosen call index, gated behind a practice run, so the rollback can be practised without a real loss.
- **Rollback result card:** a headline "Restored 9 of 9 seams · strikes 1 -> 2 (kept)" with a neutral tone when complete and a warning tone when a seam is skipped; a link to the seam checklist and a Dismiss that leaves a journal line.
- **Seam checklist as a keyboard list:** one row per seam with name, before value, after value, an outcome chip (`put back`, `skipped`, `unavailable`) and a reason. Enter expands a row in place; Escape collapses it; skipped rows sort first. Values are tabular and unit-bearing.
- **Monotonic counter row:** a small three-column table - counter, before, after - with an expected column for strikes and locked calls and a red row only when after < before.
- **Transcript diff:** line numbers, lost count, duplicated count and final length against the published limit; text-first, no colour-only marks.
- **Compare snapshots dialog:** two points chosen from the snapshot list, a field-by-field before/after table with changed rows first, Escape and a Close button, focus returned to the Compare action.
- **Export evidence:** a stamped text bundle (session ids, seam outcomes, counters, transcript lengths) copied or downloaded from the Integrity desk, with the date and ruleset pin.
- **Primary flow:** open the console -> read both sessions -> start a batch -> read the preview -> confirm -> watch the rollback result -> open a skipped seam -> compare or export.

## Data and server needs

- `SessionView` needs `callsUsed`, `callsLimit`, `strikeCount`, `strikeLimit`, `lockedCalls`, `lockHolder` and `batchInProgress` (`protocol.ts:968-1006`), or a separate `SessionConsoleView`.
- A restore report per failed batch: per seam `before`, `after`, `outcome` (`restored` / `skipped` / `unavailable`) and `reason`; strike and locked-call before/after/expected; transcript length before/after and the limit; grid state hash before/after and a rollup-cache-cleared flag.
- The dispatcher already publishes `rolledBack`, `failedIndex`, `stateHashBefore` and `stateHash` per result (`dispatcher.ts:370-372`, `manager.ts:1030-1058`); the seam report must be attached to the same envelope.
- `RunIntegrityView` needs per-seam values tied to the snapshot cursor (`protocol.ts:753-770`), and a transcript limit so the diff can be computed against an engine number.
- The failure probe must be a session option that only a practice run can set; no production route may force a failure.

## Accessibility

- The seam checklist is a real list of focusable rows with Enter to expand and Escape to collapse; focus stays in the row and returns to the console after Compare.
- Restored, skipped and unavailable are icon + word, never colour alone; counters use tabular figures with units.
- The transcript diff is text-first with line numbers; a reduced-motion setting replaces any rollback animation with a static checklist.
- The rollback result is announced politely (`aria-live="polite"`) once, and the journal line is selectable plain text.
- At 360 px the seam rows stack name over values, and Compare and Export remain 44 px targets with no horizontal scroll.

## Player mental model and learnability

- **Prerequisites:** the student knows a batch can fail halfway and that a snapshot can put the farm back.
- **Likely misconception:** "rollback means nothing happened." The strike row must show what is intentionally kept and say "kept", not "restored".
- **First success:** a practice rollback that restores every seam and keeps the strike count, ending in one clear sentence.
- **Teaching order:** sessions -> batch preview -> failure -> seam checklist -> monotonic counters -> transcript diff -> compare/export.
- **Safe practice:** the labelled failure probe on a practice run, with the real rollback path unchanged.

## Usability risks

- **A half-posted row survives** - prevention: the N-of-N headline with the full seam list; recovery: compare the pre and post snapshots.
- **A strike is read as rolled back** - prevention: the monotonic table with an expected value; recovery: file the finding with both values kept.
- **"Restored" hides a skipped seam** - prevention: the headline never says restored unless every seam is restored; recovery: skipped rows sort first and open to their reason.
- **A missing seam value reads as zero** - prevention: "unavailable" in the before or after cell; recovery: export keeps both values and the gap.
- **The compare dialog traps focus on a phone** - prevention: Escape, a Close button and focus return; recovery: the diff is also exportable as text.
- **Two sessions are mistaken for one shared farm** - prevention: a one-line rule at the top of the console; recovery: the ledger shows which run each batch touched.

## Emotional experience and pacing

- **Before:** alert - two writers on one farm is a risk, and the console says what is shared and what is not.
- **During:** tense attention on the failing batch, with the checklist filling in quietly.
- **After:** steady when every seam is put back and the strike count is kept; honest unease when one seam is skipped.
- **Peak and ending:** the peak is the rollback result; the ending is a clean evidence bundle with no skipped seam and a strike row that held.

## Juice and feedback moments

- **Rollback completes** (level 2): the seam checklist settles closed with "9 of 9" and the counters hold; reduced motion: static list with a 120 ms highlight on the headline; sound: one low note, opt-in.
- **Strike kept** (level 1): the counter row keeps its value with a brief outline, never a count-up; reduced motion: same; sound: none.
- **Evidence bundle clean** (level 3, earned): a single stamped report with the date and ruleset pin; reduced motion: static stamp; sound: quiet completion, opt-in.

## Open questions

- Should players ever run two sessions, or is this an operator-only console? The current answer is two farms, not two writers.
- How much seam detail is useful before it becomes noise - all nine always, or only non-restored rows plus a summary?
- Is the strike policy shared across sessions or per session, and which one should the console promise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A failing batch restores every listed mutable seam, or names each one it did not.
- [ ] Failure counts and locked calls never decrease across a restore.
- [ ] The grid is deep-copied and the rollup cache is cleared, evidenced by a field path.
- [ ] Transcript lines are neither lost nor duplicated, shown against the published limit.
- [ ] A skipped seam is shown as a finding, not as restored.
- [ ] The batch preview names the seams to snapshot and the strikes a failure would keep before Start.
- [ ] The rollback result reads "restored N of N" and lists every skipped seam with its reason.
- [ ] The monotonic counter row shows before, after and expected for strikes and locked calls.
- [ ] The transcript diff reports lost and duplicated lines and the final length against the limit.
- [ ] A test would fail if a strike count decreased across a restore.

## Core dependencies (out of scope)

- Session snapshot and restore, semaphore ordering and invariant checks are engine authority; the UI can only display their results.
- The engine currently scopes each session to its own run store, so a shared-farm batch rollback is an engine design change before any console can be honest.
- Transcript trimming limits and grid snapshot shapes are engine-owned; the diff must compare against them rather than choose its own.
- If a seam's before or after value is not published, the checklist keeps an honest unavailable state instead of estimating it.
