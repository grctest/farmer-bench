# Batch-rollback - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/09-batch-rollback-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Plan tray composes, reorders and previews steps, and the dispatcher really restores the session snapshot when a step fails, but there is no per-step preflight strip, no batch failure receipt listing restored and kept items, and no before/after compare panel.

## What the prompt asks for

- A Batch tray composer: numbered steps with a plain description, target and expected delta; drag or keyboard reorder.
- A preflight strip per step - green "ready", amber "check this", red "will fail" - with a reason on hover or focus, and a send button that respects a red step.
- A send confirmation summary: "5 steps - 2 change the grid, 1 changes a work order, 2 are reads."
- All-or-nothing semantics from the player's point of view: a batch succeeds together or fails together.
- A deterministic stop: the first failing step stops the batch and no later step runs.
- A failure receipt naming the failing step, its reason, the steps that were undone and any items kept because the snapshot does not cover them.
- A "Compare with before" panel within the same session and seed, showing the mutable fields the snapshot captures with changed rows highlighted.
- No promise of a rollback beyond what the snapshot covers; kept items are marked "kept", not hidden.
- A retry path that opens the failing step, and a two-step first success.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Batch composer with numbered steps | yes | yes | partial | `PlanTray` lists entries with call counts, up/down and remove (`plan-tray.tsx:35-121`); Manual has a staged batch in the tool panel (`PlayScreen.tsx` turn card) |
| Per-step preflight with readiness | no | partial | partial | "Preview plan" runs `previewCalls` (`GameScreen.tsx:579-585`), capped at 12 calls (`manager.ts:697-705`); `PreviewTicket` groups money/effect/risk/timing rows (`preview-ticket.tsx:106-190`) but there is no ready/check/will-fail strip |
| Send confirmation summary | no | no | no | "Run plan" submits immediately (`GameScreen.tsx:552-568`); the card shows only chore/call/round counts (`plan-tray.tsx:39-43`) |
| Deterministic stop | partial | partial | partial | The dispatcher stops at the first failing call and restores the snapshot (`dispatcher.ts:1742-1776`); the UI shows per-call lines, not a batch outcome |
| Failure receipt with undone steps | no | no | no | Journal lines are per call (`GameScreen.tsx:468-510`); `OutcomeBanner` shows headline, sentence and code (`outcome-banner.tsx:196-255`) |
| Kept items listed | no | no | no | The snapshot covers run state, grid store, locks and transcript (`session-snapshot.ts:13-32,67-160`); kept items are never enumerated to the player |
| Compare with before | no | no | no | No before/after state view exists; the journal stores the calls JSON only (`language.ts:66-160`) |
| Honest rollback scope | partial | partial | partial | `rolledBack`/`failedIndex` may survive as primitive details (`manager.ts:901-928,272-290`), but no copy explains the scope |
| Empty state | yes | yes | yes | "Add chores to run several in one round." (`plan-tray.tsx:46-49`) |

Legend: yes = a player-facing surface exists; partial = only raw data or a specialist tool; no = nothing in the UI.

## Gaps

- The tray is a list, not a composer with structure: entries are labeled by action name and call count (`plan-tray.tsx:51-91`), with no expected delta per step and no grouping by what each step touches.
- Preflight exists but is not a preflight: it invokes every call in dry-run and prints a ticket, and the button stays enabled whatever the result. `DRY_RUN_UNSUPPORTED` (`manager.ts:712-724`) is one line among many, not a per-step block.
- There is no batch-level receipt. `TurnResultView.results` is a flat list of `ToolEnvelopeSummary` (`protocol.ts:1221-1238`), and the dispatcher's rollback correction - earlier results rewritten to `ok: false` with `reason: 'ROLLED_BACK'`, `rolledBack: true`, `failedIndex` (`dispatcher.ts:1780-1805`) - is not surfaced as "steps 1-2 were undone".
- The snapshot's coverage is invisible. A student cannot tell that grid rasters, locks, rounds and transcript are restored (`session-snapshot.ts:67-112`) while kept items may survive.
- No compare panel: after a failed batch the player has no way to verify that the farm matches the pre-batch state, and no run id is shown to anchor the comparison.
- Retry has no entry point from the failure: the failing step is a journal line, not a button.

## Proposed UX

- **Batch tray (Guided Farm, reuse the Plan card - no new panel):** numbered rows "1. Till F-12 - changes field 1", "2. Plant corn on F-12 - changes field 1, spends 12 bags", "3. Sell 500 bu - changes cash". Each row has a kind icon, the entity and the expected delta; reorder with the existing up/down buttons plus announced positions.
- **Preflight strip:** after "Check batch", each row gets a chip - "ready", "check this: price will move", "will fail: no crew hour" - and the reason is shown inline on focus. Red rows keep "Send anyway" available but warned, matching the dispatcher's real behavior.
- **Send confirmation:** "5 steps - 2 change the grid, 1 changes a work order, 2 are reads. This uses 1 round." above the send button.
- **Failure receipt (replaces the flat list after a batch):** "Stopped at step 3: no free crew hour. Steps 1-2 were undone. Kept: nothing outside the snapshot - check the compare panel." When kept items are reported: "Kept: work-order settings (not covered by undo) - review before retrying."
- **Compare panel (inside the receipt):** two columns of captured fields - cash, NAV, grid checksum, rounds left, locked calls - before and after, changed rows highlighted, with the run id and turn id in the header.
- **Retry:** "Fix step 3" reopens the step dialog with its inputs preserved; "Remove step 3" drops it and re-runs preflight.
- Primary flow: add steps -> check batch -> read the strip -> send with the summary -> read success or the failure receipt -> compare -> fix and retry.
- **Success receipt:** one card for the whole batch: "5 steps done - cash $12,400 -> $11,980, 1 round used", each step checked off.

## Data and server needs

- Extend the turn result with a batch receipt: `failedIndex`, `stoppedStepName`, `restoredSections`, `keptItems[]` (label, id, link), `stateHashBefore/After`, `navBefore/After`, `roundsCharged`, `runId`, `turnId`. The dispatcher already has the failed index, the snapshot and the restored hash/nav (`dispatcher.ts:1742-1805`).
- Enumerate the snapshot's covered seams from `SessionMutableSnapshot` (`session-snapshot.ts:13-32`) so the UI can say what was restored without guessing.
- Add a preflight envelope per step: `readiness: 'ready' | 'check' | 'blocked'`, `reason`, `expectedChanges[]` from each tool's dry-run data (`previewChanges` already exists, `manager.ts:723-730`).
- Raise the preview cap or allow chunked previews so a 12-step batch can all be checked; today it is capped at 12 calls (`manager.ts:704-706`).
- Keep the engine authoritative: the UI must display the dispatcher's restore result and never simulate a rollback.

## Accessibility

- Step status is text plus icon ("ready", "check", "will fail"), never color alone.
- The receipt is a structured list with headings, copyable as plain text.
- Reordering is keyboard-operable with announced positions ("step 2 of 5").
- The compare panel is a real table with captions and headers, tabular figures and signed deltas.
- Reduced motion: the receipt appears without unfolding and compare rows highlight in place.
- Sound is opt-in: a soft stack sound on send and a calm low tone on failure.

## Player mental model and learnability

- **Prerequisites:** the student knows one action can fail and that a batch is several actions.
- **Likely misconception:** "A failed batch leaves the successful steps done." The failure receipt and the compare panel show the rollback.
- **First success:** sending a two-step batch and seeing one receipt for both.
- **Teaching order:** add steps -> preflight -> send -> success receipt -> intentional failure -> restore receipt -> compare.
- **Safe practice:** Practice mode; a failed batch is exactly the lesson, and the compare panel makes it visible.

## Usability risks

- **Partial progress hides after a failure** - prevention: the compare panel is part of the failure receipt, not a separate action; recovery: kept items are listed with links.
- **The UI promises a full rollback it cannot deliver** - prevention: the receipt only lists captured seams, and kept items are named; recovery: the snapshot's coverage is stated in the detail drawer.
- **A later step runs after a failure** - prevention: the receipt says "stopped at step N"; recovery: step ids in the compare panel prove none ran.
- **Trust risk - the before/after comparison uses a fresh run** - prevention: the compare panel is explicitly within the same session and seed; recovery: the run id and turn id are shown.

## Emotional experience and pacing

- **Before:** efficiency - several chores in one motion.
- **During:** careful composition, with preflight as a safety rail.
- **After:** safety on failure - nothing half-done; satisfaction on success.
- **Peak and ending:** the peak is the failure receipt being honest; the ending is a clean retry. Remove the dread of "what did that leave behind?".

## Juice and feedback moments

- **Batch sent** (level 1): the step list collapses into one progress line; reduced motion: instant collapse; sound: a soft stack click, opt-in.
- **Batch succeeds** (level 2): the receipt checks off each step and the total settles; reduced motion: final receipt; sound: a short completion chime, opt-in.
- **Batch fails and restores** (level 2): the failing step is marked, restored rows flip back visibly, kept rows stay highlighted; reduced motion: static rows with labels; sound: a low, calm tone, opt-in.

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

- The engine owns the session snapshot, the restore and the batch execution (`runner/session-snapshot.ts`, `runner/dispatcher.ts`); the UI displays the result and never simulates a rollback.
- Which mutable seams the snapshot captures is an engine property; the receipt can only enumerate what the engine reports.
- Tool error envelopes and the restore trigger are runner behavior; the UI presents the failing step and its code.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - The tray is a list, not a composer with structure: entries are labeled by action name and call count (`plan-tray.tsx:51-91`), with no expected delta per step and no grouping by what each step touches.
  - Preflight exists but is not a preflight: it invokes every call in dry-run and prints a ticket, and the button stays enabled whatever the result. `DRY_RUN_UNSUPPORTED` (`manager.ts:712-724`) is one line among many, not a per-step block.
  - There is no batch-level receipt. `TurnResultView.results` is a flat list of `ToolEnvelopeSummary` (`protocol.ts:1221-1238`), and the dispatcher's rollback correction - earlier results rewritten to `ok: false` with `reason: 'ROLLED_BACK'`, `rolledBack: true`, `failedIndex` (`dispatcher.ts:1780-1805`) - is not surfaced as "steps 1-2 were undone".
  - The snapshot's coverage is invisible. A student cannot tell that grid rasters, locks, rounds and transcript are restored (`session-snapshot.ts:67-112`) while kept items may survive.
  - No compare panel: after a failed batch the player has no way to verify that the farm matches the pre-batch state, and no run id is shown to anchor the comparison.
  - Retry has no entry point from the failure: the failing step is a journal line, not a button.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
