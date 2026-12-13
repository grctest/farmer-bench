# Batch-rollback farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/09-batch-rollback-farmer.md`. Focus: a batch is all-or-nothing, and the failure receipt tells the player the truth about what was undone and what was kept.

## Player fantasy

You hand the farm office a stack of chores at once. If one page is rejected, the whole stack is handed back with a note saying what was undone and what was already filed. You never have to guess whether half the batch stuck.

## Goals

- **One unit of work:** a batch succeeds together or fails together from the player's point of view.
- **Preflight first:** obvious problems are named before the batch is sent.
- **Deterministic stop:** the first failing step stops the batch and no later step runs.
- **Honest restore:** the receipt lists exactly what the snapshot restored and anything it kept.
- **No false promise:** the UI never claims a full rollback beyond what the snapshot actually covers.
- **Inspectable:** the player can compare the session before and after within the same run.
- **Learning:** the student learns that a failed batch is not partial progress.

## Where it appears

- **Guided Farm:** the Batch tray - a composer with numbered steps, a preflight summary and a "Send batch" button - plus the failure receipt and the "Compare with before" panel.
- **Manual:** the batch tool form with a step list and the same preflight - brief.
- **AI cockpit:** the batch call with each step's envelope, the failing step and the restore result - brief.

## Core loop

1. **Notice** the batch tray: steps, their order and any preflight warning.
2. **Choose** steps from the farm's actions and arrange them in the order that matters.
3. **Confirm** the preflight summary, which names what will change and what looks risky.
4. **See** either a success receipt or a failure receipt with the stopped step and the restore summary.
5. **Plan** the retry from the "Compare with before" panel, removing or fixing the failing step.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Add a step | Batch tray > Add | Action + target | Step appended with its expected effect |
| Remove or reorder | Step row | - | The batch composition changes before sending |
| Run preflight | Batch tray | - | Warnings and blocking issues per step |
| Send the batch | Batch tray > Send | Confirmation | Steps run in order or the batch stops and restores |
| Read the failure receipt | Result panel | - | Failing step, reason, restored items and kept items |
| Compare with before | Receipt > Compare | - | Before/after state within the same session |

## Screens and panels

- **Batch composer:** numbered steps, each with a plain description, the entity and the expected delta; drag or keyboard reorder.
- **Preflight strip:** green "ready", amber "check this", red "will fail" per step, with a reason on hover or focus.
- **Send confirmation:** "5 steps - 2 change the grid, 1 changes a work order, 2 are reads."
- **Failure receipt:** "Stopped at step 3: [reason]. Steps 1-2 were undone. Kept: [items the snapshot does not cover]." when the engine reports kept items; otherwise "Some work-order settings may not be covered by undo - review them before retrying."
- **Compare panel:** a two-column before/after list of the mutable fields the snapshot captures, with changed rows highlighted.
- **Empty state:** "No batch yet. Add steps to do several chores at once."

## Feedback and consequences

- **Before commitment:** preflight names blocking steps; the send button is disabled while a red step remains, or warns clearly if the engine will still accept it.
- **After commitment:** success shows one receipt for the whole batch; failure shows the stopped step and the restore summary.
- **After failure:** the compare panel opens with the restored values; kept items are marked "kept" rather than hidden.
- **Never hide:** a step that was skipped, an item that survived the rollback, or a state the snapshot does not capture - the receipt says so.

## Progression and unlocks

- **New player:** a two-step batch with a simple success receipt.
- **First failure:** the failure receipt and compare panel are introduced with a tutorial hint.
- **Mid game:** preflight and step reordering.
- **Later:** planning multi-day chores as batches becomes efficient.

## Failure and recovery

- "Step 3 failed: no free crew hour. Steps 1-2 were undone - your farm is as it was for the covered state." -> "Fix step 3" opens the step.
- "One work-order setting was kept after undo. Review it before retrying." -> the kept item is listed and linked.
- "This batch stopped before any changes." -> the compare panel confirms.
- "The batch result couldn't be fully read. Check the compare panel before retrying." -> the receipt keeps the step ids.
- A failed batch never runs later steps and never silently claims success.

## Workers and automation

Batch steps can dispatch crew, change work orders or move the grid; the composer groups them by what they touch. The failure receipt attributes the failing step to its tool and, when relevant, to the crew or machine that was unavailable. A batch sent by an AI job shows the same receipt to the player, with the model's step list.

## Accessibility and comfort

- Step status is text plus icon ("ready", "check", "will fail"), never color alone.
- The receipt is a structured list with headings, copyable as plain text.
- Reordering is keyboard-operable with announced positions ("step 2 of 5").
- Reduced motion: the receipt appears without unfolding; the compare rows highlight in place.
- Sound is opt-in: a soft stack sound on send and a calm low tone on failure.

## Player mental model and learnability

- **Prerequisites:** the student knows one action can fail and that a batch is several actions.
- **Likely misconception:** "A failed batch leaves the successful steps done." The failure receipt and compare panel show the rollback.
- **First success:** sending a two-step batch and seeing one receipt for both.
- **Teaching order:** add steps -> preflight -> send -> success receipt -> intentional failure -> restore receipt -> compare.
- **Safe practice:** Practice mode; a failed batch is exactly the lesson, and the compare panel makes it visible.

## Usability risks

- **Partial progress hides after a failure** - prevention: the compare panel is part of the failure receipt, not a separate action; recovery: kept items are listed with links.
- **The UI promises a full rollback it cannot deliver** - prevention: the receipt only lists captured seams, and kept items are named; recovery: the engine's snapshot coverage is stated in the detail drawer.
- **A later step runs after a failure** - prevention: the receipt says "stopped at step N"; recovery: step ids in the compare panel prove none ran.
- **Trust risk - the before/after comparison uses a fresh run** - prevention: the compare panel is explicitly within the same session and seed; recovery: the run id is shown.

## Emotional experience and pacing

- **Before:** efficiency - several chores in one motion.
- **During:** careful composition, with preflight as a safety rail.
- **After:** safety on failure - nothing half-done; satisfaction on success.
- **Peak and ending:** the peak is the failure receipt being honest; the ending is a clean retry. Remove the dread of "what did that leave behind?".

## Juice and feedback moments

- **Batch sent** (level 1): the step list collapses into one progress line; reduced motion: instant collapse; sound: a soft stack click, opt-in.
- **Batch succeeds** (level 2): the receipt checks off each step and the total settles; reduced motion: final receipt; sound: a short completion chime, opt-in.
- **Batch fails and restores** (level 2): the failing step is marked, the restored rows flip back visibly, and kept rows stay highlighted; reduced motion: static rows with labels; sound: a low, calm tone, opt-in.

## Open questions

- Should batches be a Guided Farm verb, a Manual-only power tool, or both?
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

## Core dependencies (out of scope)

- The engine owns the session snapshot, the restore and the batch execution; the UI displays the result and never simulates a rollback.
- Which mutable seams the snapshot captures is an engine property; the receipt can only enumerate what the engine reports.
- Tool error envelopes and the restore trigger are runner behavior; the UI presents the failing step and its code.
