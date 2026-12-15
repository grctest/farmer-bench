# Batch rollback - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/09-batch-rollback-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the Plan tray can compose, preview and send several calls, but the runner applies them independently with no restore on failure, and the tray has no preflight, failure receipt or before/after comparison.

## What the prompt asks for

- One unit of work: a batch succeeds together or fails together from the player's point of view.
- Preflight first: obvious problems are named before the batch is sent.
- Deterministic stop: the first failing step stops the batch and no later step runs.
- Honest restore: the receipt lists exactly what the snapshot restored and anything it kept.
- No false promise: the UI never claims a rollback beyond what the snapshot covers.
- Inspectable: the player can compare the session before and after within the same run.
- A Batch tray with numbered steps, a preflight summary, a "Send batch" button, a failure receipt and a "Compare with before" panel.
- Per-step expected effects, a reorder that is bounded and announced, and a send confirmation with counts.
- In-tray receipts for success and failure, with "Retry" and "Done".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Batch composer | yes | yes | partial | `plan-tray.tsx:35-127`; entries added in `action-dialog.tsx:789-814` |
| Numbered steps with expected effect | partial | partial | no | An `ol` with label, call count and detail, `plan-tray.tsx:51-96`; no step number or expected delta |
| Reorder / remove | yes | yes | no | Up, down and remove buttons, `plan-tray.tsx:66-93` |
| Preflight | no | no | no | No preflight surface; `PlanTray` sends directly, `plan-tray.tsx:98-113` |
| Send confirmation with counts | no | no | no | "Run plan" acts immediately, `GameScreen.tsx:647-675` |
| All-or-nothing execution | no | no | no | Calls apply independently, `dispatcher.ts:1811-1813` |
| Deterministic stop | no | no | no | Every call is invoked in order regardless of an earlier rejection, `dispatcher.ts:1814-1824` |
| Failure receipt with restored/kept | no | no | no | No receipt stage; results go to the journal, `GameScreen.tsx:529-570` |
| Compare with before | no | partial | no | Only a seam list in the integrity desk, `history-desk.tsx:383-437` |
| Rollback honesty | partial | partial | no | The protocol has `rolledBack`/`failedIndex` (`protocol.ts:4261-4263`) but the runner never sets them |
| Batch preview | yes | yes | no | "Preview plan" calls `api.previewCalls`, `GameScreen.tsx:676-690`; per-call previews, not a transactional one |

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

## Gaps

- **The batch is not atomic.** `invokeBatch` takes a snapshot (`dispatcher.ts:1796`) but then invokes every call in order and keeps the results: "one rejection never discards the others' effects" (`dispatcher.ts:1811-1813`).
- **The restore path exists but is not wired.** `restoreSessionMutable` is defined (`session-snapshot.ts:102-160`), re-exported (`dispatcher.ts:108-113`) and exercised only by a contract test (`tests/unit/zz-todo-v3-contracts.test.ts:255`); the production batch path never calls it.
- **No preflight.** The tray has no per-step validation, no blocking reason and no summary of what the batch will touch (`plan-tray.tsx:35-127`).
- **No confirmation.** "Run plan" dispatches at once; the player sees the call count only in the tray header (`plan-tray.tsx:39-43`).
- **No failure receipt.** The journal receives one line per result (`GameScreen.tsx:529-570`), not a stopped step, a restore summary or kept items.
- **No compare panel.** The integrity desk lists the seams a rollback would have to restore and says "none is published today" (`history-desk.tsx:383-397`); there is no before/after view.
- **Rollback fields are dead on the wire.** The runner declares `rolledBack` and `failedIndex` (`dispatcher.ts:370-371`) and the manager reads them from a payload (`sessions/manager.ts:1030-1055`), but nothing produces them, so the witness strip can never show a rollback.
- **The step row hides the deal.** It shows a label and call count, not the entity or expected effect, so two similar chores are indistinguishable before sending.

## Proposed UX

- **Batch tray.** Header "3 chores · 5 calls". Each numbered row: "2 · Harvest field 3 · 42 ac · combine 1, crew 2 · expected 380 bu, 1,200 c". Drag handle plus Move up/down with announced positions ("step 2 of 5 moved to 1").
- **Preflight strip.** After every edit, a per-step chip: "ready", "check this" or "will fail", with the reason on hover, focus and tap. Blocking steps disable Send and the button names the step.
- **Send confirmation.** "5 steps - 2 change the grid, 1 changes a work order, 2 are reads. Step 4 will fail: no free crew hour." Buttons "Send 5 steps" and "Back".
- **During:** the step list collapses to one progress line, "Step 3 of 5 - spraying field 3", with a cancel that is only offered if the engine supports it.
- **Success receipt.** Every step checked, the totals settled (cash, acres, affected records) and the actions "Done" and "Plan another".
- **Failure receipt.** "Stopped at step 3: no free crew hour. Steps 1-2 were undone." Then two labelled lists, "Restored" and "Kept - not restored", each row with its field and a link. If the engine reports kept items: "Some work-order settings may not be covered by undo - review them before retrying." Actions "Fix step 3", "Retry" and "Done".
- **Compare panel.** Inline below the receipt, two columns "Before" and "After", changed rows highlighted, the run id and seed shown, and a note that the comparison is within the same session.
- **Empty state.** "No batch yet. Add steps to do several chores at once."

## Data and server needs

- The session snapshot already captures run, rounds, failure counts, locked calls, idempotency, transcript lengths, grid store, tool-name cache and a run checkpoint (`session-snapshot.ts:11-35`); the runner must call `restoreSessionMutable` on a failed batch and report what it restored.
- Fill the existing `rolledBack` and `failedIndex` envelope fields (`dispatcher.ts:370-371`, `protocol.ts:4261-4263`) per result, so the journal witness and the receipt agree.
- Add a bounded batch receipt: stopped index, failing call name and code, restored seam names, kept seam names, and the before/after values the compare panel is allowed to show.
- Publish the snapshot's coverage (which seams it captures and which it does not) so the receipt never promises more than the snapshot holds.
- Add a preflight endpoint, or make `previewCalls` return per-call state changes and blocking issues in one batch pass (`sessions/manager.ts:793`).
- Keep raw tool names, args and ids in the details disclosure; the receipt shows plain descriptions and entity labels.

## Accessibility

- Step status is text plus icon ("ready", "check", "will fail"), never colour alone.
- The receipt is a structured list with headings, copyable as plain text, and restored versus kept rows are distinguished by label and icon, not hue.
- Reordering is keyboard-operable with announced positions; drag is never the only path.
- The compare panel is reached with Tab, rows are a table with headers, Escape leaves it and returns focus to the receipt.
- Reduced motion: the receipt appears without unfolding and compare rows highlight in place.
- Sound is opt-in: a soft stack sound on send and a calm low tone on failure.
- At 360 px the step rows and the two-column compare become one column (field, then before -> after) with no horizontal overflow; Send and Retry are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows one action can fail and that a batch is several actions.
- **Likely misconception:** "A failed batch leaves the successful steps done." The failure receipt and compare panel show the rollback instead.
- **First success:** sending a two-step batch and receiving one receipt for both.
- **Teaching order:** add steps -> preflight -> send -> success receipt -> intentional failure -> restore receipt -> compare.
- **Safe practice:** Practice mode; a failed batch is the lesson, and the compare panel makes it visible without cost.

## Usability risks

- **Partial progress hides after a failure** - prevention: the compare panel is part of the failure receipt, not a separate action; recovery: kept items are listed with links.
- **The UI promises a full rollback it cannot deliver** - prevention: the receipt lists only captured seams and names kept items; recovery: the detail drawer states the snapshot coverage.
- **A later step runs after a failure** - prevention: the receipt says "stopped at step N"; recovery: step ids in the compare panel prove none ran.
- **Trust risk - the comparison uses a fresh run** - prevention: the compare panel is explicitly within the same session and seed; recovery: the run id is shown.
- **Send is disabled by an unexplained red step** - prevention: the button names the blocking step and reason; recovery: fixing the step re-enables Send without losing the composition.
- **A kept item is read as restored** - prevention: kept rows are labelled "kept - not restored" and visually distinct; recovery: each links to its record.

## Emotional experience and pacing

- **Before:** efficiency - several chores in one motion.
- **During:** careful composition, with preflight as a safety rail.
- **After:** safety on failure - nothing half-done; satisfaction on success.
- **Peak and ending:** the peak is the failure receipt being honest; the ending is a clean retry. Remove the dread of "what did that leave behind?".

## Juice and feedback moments

- **Batch sent** (level 1): the step list collapses into one progress line; reduced motion: instant collapse; sound: a soft stack click, opt-in.
- **Batch succeeds** (level 2): the receipt checks off each step and the total settles; reduced motion: final receipt; sound: a short completion chime, opt-in.
- **Batch fails and restores** (level 2): the failing step is marked, restored rows flip back visibly and kept rows stay highlighted; reduced motion: static rows with labels; sound: a low, calm tone, opt-in.

## Open questions

- Should batches be a Guided Farm verb, a Manual power tool, or both?
- How much of the snapshot's coverage should a student see by default?
- Should a kept (unrestored) item block a retry until it is reviewed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A failing step stops the batch and no later step runs.
- [ ] The failure receipt lists what was restored and what was kept.
- [ ] The UI never claims a rollback beyond what the snapshot captures.
- [ ] The before/after comparison is within the same session, not against a fresh run.
- [ ] The grid and work-order state after a failed batch match the compare panel.
- [ ] No raw tool name, action id or JSON appears on a player surface; a step reads as its plain description plus entity, with ids only in the details disclosure.
- [ ] Every step row states its expected effect, and the send confirmation restates the preflight counts and red reasons.
- [ ] The result is a receipt stage inside the tray - success or failure with restored and kept rows - not a toast after the tray closes.
- [ ] A test names the rollback honesty: with a kept item, the receipt lists it as kept and the UI never claims a full rollback.

## Core dependencies (out of scope)

- The engine owns the session snapshot, the restore and the batch execution; the UI displays the result and never simulates a rollback.
- Which mutable seams the snapshot captures is an engine property; the receipt can only enumerate what the engine reports.
- Tool error envelopes and the restore trigger are runner behaviour; the UI presents the failing step and its code.
