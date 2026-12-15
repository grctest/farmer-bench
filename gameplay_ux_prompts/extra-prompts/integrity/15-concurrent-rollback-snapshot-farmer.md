# Concurrent-rollback snapshot farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/15-concurrent-rollback-snapshot-farmer.md`. Focus: the Guided Farm / evidence-view experience of a failing batch under two contending sessions restoring every mutable seam.

## Player fantasy

You are the operator watching two hands work the same farm at once. When one batch fails halfway, you want the farm restored exactly to the moment before it started - no half-posted row, no stale grid, no lost strike - and you want the failure itself to stay on the record. Nothing should leak from one session into the other.

## Goals

- **Disclose the risk:** session limits, failing-batch risk and the seams a snapshot covers are visible before calls are issued.
- **Restore every seam:** identity, round and reflection counters, failure counts, locked calls, idempotency envelopes, transcript length, grid state and the store checkpoint.
- **Keep the lock:** failure counts and locked calls stay monotonic so the 3-strike lock survives a restore.
- **Copy, don't alias:** the grid is deep-copied and the rollup cache is cleared on restore.
- **Keep the transcript:** no line is lost or duplicated by the rollback.
- **Show evidence:** restored state equals the pre-batch snapshot except for intentional monotonic counters.

## Where it appears

- **Guided Farm / evidence view:** the Runs page's Session Console, the seam checklist, the rollback result, and the Integrity desk's rollback evidence.
- **Manual:** the read-only session table - brief.
- **AI cockpit:** two session rows with batch status and rollback result - brief.

## Core loop

1. **Notice** the Session Console: two sessions, calls used and limit, strikes, and "batch in progress".
2. **Choose** to start a batch in each session, or observe one already running.
3. **Confirm** after the preview: calls to issue, seams snapshotted, and the rollback plan.
4. **See** one batch fail: "Rolled back 9 of 9 seams. Strikes 2 of 3 kept."
5. **Plan** next: compare the pre and post snapshots, or export the evidence.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open Session Console | Runs > Sessions | - | Two session cards with limits and strikes |
| Start a batch | Session card > Batch | Calls | Snapshot taken before the first call |
| Force a failure | Batch > Fail probe (labelled test) | Call index | Batch fails; rollback runs |
| Inspect seams | Rollback result > Seams | - | Checklist with restored or skipped |
| Compare snapshots | Console > Compare | Two points | Field-by-field before and after |
| Export evidence | Integrity desk > Rollback evidence | Season | Seam and counter report |
| Open a seam | Seam checklist > seam | Seam (list of nine), Enter | Before and after values, restored or skipped, with the reason |

## Screens and panels

- **Session cards:** session id, calls used and limit, strikes, and lock state.
- **Seam checklist:** identity, round and reflection counters, failure counts, locked calls, idempotency envelopes, transcript length, grid, store checkpoint - each restored or skipped.
- **Rollback result:** restored N of N, exceptions, and the strike count before and after.
- **Monotonic counter row:** before, after and expected for strikes and locked calls.
- **Transcript diff:** lost lines, duplicated lines, and the final length against the limit.
- **Empty state:** "No concurrent sessions yet. Start a second session to see the console."

## Feedback and consequences

- **Before commitment:** "This batch will snapshot 9 seams. A failure restores them."
- **After commitment:** "Batch failed at call 4. Restored 9 of 9. Strikes 1 -> 2 (kept)."
- **Warnings:** "Grid was aliased, not copied." is a red finding with the field path.
- **Never hide:** a seam not restored, a counter that went backwards, or a lost transcript line.
- **Deal before commitment:** the batch preview lists the seams to be snapshotted, the calls to issue and the strike count a failure would keep, before Start is enabled.
- **Receipt:** the rollback result stays on the console: restored N of N, strikes before -> after, transcript length and a link to the seam checklist, until dismissed.

## Progression and unlocks

- **New player:** the session cards after the first concurrent run.
- **Mid game:** the seam checklist after the first rollback.
- **Later:** the compare view and the failure probe, after one clean season.

## Failure and recovery

- "The batch failed and was rolled back. Your farm is at the pre-batch state." -> continue from the snapshot.
- "One seam was not restored: locked calls." -> that is a finding; the console keeps both values.
- "The snapshot is unavailable for this session." -> shown as "unavailable", never "restored".
- The failure stays in the transcript with the strike count, and the other session continues if it holds the lock.

## Workers and automation

Two sessions are like two crew hands on one farm. The console shows which session holds the lock, what the other is waiting for, and which one failed.

## Accessibility and comfort

- The seam checklist is keyboard navigable; Enter opens a seam's before and after.
- Counters are tabular; restored and skipped are icon + word, never colour alone.
- The transcript diff is text-first, with line numbers, not colour highlights alone.
- Reduced motion: the rollback is a static checklist, never a spinning recovery; sound is opt-in.
- Plain words - "put back", "kept" - before "restore" and "monotonic".
- Keyboard path: the seam checklist is a list; Enter opens a seam's before and after, Escape collapses it back to the seam row, and the compare view returns focus to the console.
- 360 px: the seam checklist and counter rows stack name over value with no horizontal scroll; Compare and Export are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a batch can fail halfway and that a snapshot can put things back.
- **Likely misconception:** rollback means nothing happened. The strike row shows what is intentionally kept.
- **First success:** a rollback with all seams restored and the strike count kept.
- **Teaching order:** sessions -> batch -> failure -> seams -> counters -> transcript.
- **Safe practice:** the failure probe runs on a practice run with a labelled batch.

## Usability risks

- **A half-posted row survives** - prevention: the seam checklist with N of N; recovery: compare the snapshots.
- **A strike is rolled back** - prevention: the monotonic counter row; recovery: file the finding.
- **Grid aliasing leaks state** - prevention: the deep-copy check; recovery: report the field path.
- **Trust risk:** a "restored" badge that skips a seam - prevention: N of N with the full list; recovery: open the skipped seam.
- **The compare dialog traps focus on a phone** - prevention: Escape and a Close button, focus returns to the compare action; recovery: the diff is also exportable.
- **A missing seam value reads as zero** - prevention: "unavailable" in the before or after cell; recovery: the export keeps both values and the gap.

## Emotional experience and pacing

- **Before:** alert - two writers on one farm is a risk.
- **During:** tense attention on the failing batch.
- **After:** steady when the rollback restores and the lock survives.
- **Peak and ending:** the peak is the rollback result; the ending is an evidence bundle with no skipped seam.

## Juice and feedback moments

- **Rollback completes** (level 2): the seam checklist closes with N of N; reduced motion: static list; sound: one low note, opt-in.
- **Strike kept** (level 1): the counter row holds its value; reduced motion: same; sound: none.
- **Evidence bundle clean** (level 3): a stamped report; reduced motion: static stamp; sound: quiet completion, opt-in.

## Open questions

- Should players ever run two sessions, or is this an operator-only view?
- How much seam detail is useful before it becomes noise?
- What is the right strike policy across two sessions - shared or per session?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A failing batch restores every listed mutable seam.
- [ ] Failure counts and locked calls never decrease across a restore.
- [ ] The grid is deep-copied and the rollup cache is cleared.
- [ ] Transcript lines are neither lost nor duplicated.
- [ ] A skipped seam is shown as a finding, not as restored.
- [ ] The batch preview names the seams to snapshot and the strikes a failure would keep before Start.
- [ ] The rollback result reads "restored N of N" and lists every skipped seam with its reason.
- [ ] The monotonic counter row shows before, after and expected for strikes and locked calls.
- [ ] The transcript diff reports lost and duplicated lines, and the final length against the limit.
- [ ] A test would fail if a strike count decreased across a restore.

## Core dependencies (out of scope)

- Session snapshot and restore, semaphore ordering and invariant checks are engine authority; the UI displays the seam results.
- Transcript trimming limits are engine-owned; the diff compares against them rather than choosing its own.
- If a seam's before or after value is not published, the checklist keeps an honest unavailable state.
