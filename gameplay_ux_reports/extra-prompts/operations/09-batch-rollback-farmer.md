# Batch rollback - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/09-batch-rollback-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the receipt side stronger than the composer side. The wire publishes per-call `rolledBack` and `failedIndex` (`src/_elysia/app/src/protocol.ts:4806-4811`) and the shared receipt renders a "rolled back" chip plus a per-call fate (`src/_astro/src/components/common/game-ui.tsx:395-402`, `:559-563`); the operator-facing integrity desk even reads the witness as "rolled back (call N failed)" (`src/_astro/src/game/integrity-plan.ts:406-433`). The Guided Farm Plan tray, however, is a simple ordered list with move/remove, Run/Preview/Clear (`src/_astro/src/components/game/plan-tray.tsx:52-125`): no preflight, no per-step expected effect, no "Compare with before" panel, no honesty statement about snapshot coverage, and no kept-items list. Raw tool names are still printed on the receipt.

## What the prompt asks for

- A batch succeeds together or fails together from the player's point of view.
- Obvious problems are named in preflight before dispatch.
- The first failing step stops the batch; no later step runs.
- The receipt lists exactly what the snapshot restored and anything it kept.
- The UI never claims a full rollback beyond snapshot coverage.
- The player can compare session before and after within the same run.
- A Batch tray with numbered steps, preflight summary and Send.
- A failure receipt with stopped step, restored items and kept items.
- Step rows show expected effects; reordering is keyboard-operable with announced positions.
- No raw tool name, action id or JSON on a player surface; ids live in a details disclosure.
- In-dialog receipt stage with Retry/Done rather than a toast after closing.
- A test that names rollback honesty when a kept item exists.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Batch/plan composer with ordered steps | partial | partial | no | `plan-tray.tsx:52-98`, move/remove `:68-95` |
| Per-step expected effect | partial | partial | no | `entry.detail` free text, `plan-tray.tsx:62-66`; no typed delta |
| Keyboard reorder with announced position | partial | partial | no | Move earlier/later buttons, `plan-tray.tsx:68-86`; no "step 2 of 5" announcement |
| Preflight with per-step status | no | no | no | No preflight in `plan-tray.tsx`; only whole-plan preview `:108-115` |
| Send with bounded confirmation | no | no | no | "Run plan" fires directly, `plan-tray.tsx:100-107` |
| Faithful dry-run preview of the batch | partial | partial | no | `PreviewResults`, `plan-tray.tsx:125`; server has no dry-run witness, `integrity-plan.ts:646-652` |
| Faithful result receipt | partial | partial | partial | `ToolReceipt` fates, `game-ui.tsx:395-402`, `:539-579` |
| Stopped-step identification | partial | partial | no | `failedIndex` on wire (`protocol.ts:4810-811`); integrity desk "call N failed", `integrity-plan.ts:416-419` |
| Rolled-back call chip | partial | partial | no | `game-ui.tsx:559-563` |
| Restored vs kept items | no | no | no | No `kept` field in `protocol.ts:4790-4814`; no receipt row |
| Snapshot coverage disclosure | no | no | no | No coverage statement anywhere in player UI |
| Compare before/after within same session | partial | partial | no | Cash before/after on receipt, `game-ui.tsx:523-538`; not a general field/order diff |
| Retry / Done from receipt stage | no | no | no | Receipt is a strip in the dialog, `action-dialog.tsx:492-505` |
| No raw tool name or code on receipt | no | no | no | `call.name` and `call.code` rendered, `game-ui.tsx:546-568` |

## Gaps

- **No preflight.** Plan rows show a label, a call count and optional free-text detail (`plan-tray.tsx:58-66`); there is no green/amber/red status, no blocking reason per step and no send confirmation that restates what the batch touches.
- **No expected effect on a step.** `entry.detail` is unstructured text, so the player cannot see "will move 2 h of crew" or "will change field 4" before committing.
- **No stopped-step message on the player receipt.** `failedIndex` is published (`protocol.ts:4810-811`) and the integrity desk interprets it (`integrity-plan.ts:416-419`), but the player receipt only knows a generic "rolled back" chip (`game-ui.tsx:559-563`).
- **No restored/kept distinction.** There is no `kept` field in `ToolEnvelopeSummary` (`protocol.ts:4790-4814`) and no receipt row that labels an item "kept - not restored". The prompt's central honesty rule cannot be met from the current wire.
- **No snapshot coverage statement.** The UI cannot say what the snapshot does not cover because the engine does not publish coverage; the receipt could otherwise say "Some work-order settings may not be covered by undo - review them before retrying."
- **Compare is cash-only.** `ToolReceipt` shows cash before/after (`game-ui.tsx:523-538`); there is no two-column mutable-field diff within the same session and seed, and no run id shown.
- **Raw tool names and codes on the receipt.** `call.name` and `call.code` are rendered directly (`game-ui.tsx:546-568`); this is the clearest violation of the no-raw-names criterion.
- **Receipt is not a stage with Retry/Done.** The action dialog's receipt stage uses `ReceiptStage` (`action-dialog.tsx:492-505`) with "Do another", but there is no failure-specific retry that preserves the plan composition.

## Proposed UX

- **Batch tray, upgraded in place.** Keep the existing ordered list (`plan-tray.tsx:52-98`) and add a leading step number with a text status ("ready / check / will fail"), a one-line expected effect from the step's preview, and a reason on focus/hover. Reordering uses the existing Move earlier/later buttons; announce "Step 2 of 5 moved to 1" via `aria-live`.
- **Preflight strip.** Before Run, show counts by what the batch touches: "5 steps - 2 change the grid, 1 changes a work order, 2 are reads", plus each red step's reason. The "Run plan" button names a blocking step when disabled rather than greying out silently.
- **Send confirmation.** Reuse the action dialog preview stage (`action-dialog.tsx:506-560`) to restate the preflight counts and red reasons, with the engine label "preview". Note the honest limit: there is no server-side dry-run witness today (`integrity-plan.ts:646-652`), so preview is an isolated copy, not a guarantee.
- **Failure receipt as a stage.** When a call carries `failedIndex` or `rolledBack` (`protocol.ts:4808-4811`), the tray stays open on a receipt stage: "Stopped at step 3: reason. Steps 1-2 were undone. Kept: ...". It offers "Fix step 3", "Retry" and "Done". No toast after close.
- **Kept-items honesty.** Publish a `keptItems` list on the result; render each row as "kept - not restored" with a link to its record, visually distinct from restored rows. When the engine cannot publish coverage, say "Some work-order settings may not be covered by undo - review them before retrying" instead of claiming a full rollback.
- **Compare panel.** A two-column before/after list of the mutable fields the snapshot captures, with the same session and seed stamped at the top. Cash before/after already exists (`game-ui.tsx:523-538`) and can be the first row; extend to field/work-order fields when published.
- **No raw names.** Translate `call.name` and `call.code` into plain action labels with a details disclosure carrying the raw values. Reuse `toolLabel` (`workforce-panel.tsx:11`, `:170`) as the shared map.
- **Mode variants.** Manual keeps its step-list form with the same preflight; the AI cockpit shows each step's envelope, the failing index and the restore result beside the model's step list. No new desk.

## Data and server needs

- Add to `ToolEnvelopeSummary` (`protocol.ts:4790-4814`) a bounded `restoredItems`, `keptItems`, `failReason` and `snapshotCoverage` field, all engine-reported; the UI must not reconstruct them.
- Publish the failing step's plain reason with `failedIndex`, not just a code, so the receipt can name the step and the cause.
- Publish the session id/seed on the receipt so the compare panel can state "same session" truthfully.
- Keep ` rolledBack`/`failedIndex` as-is (they already exist) and ensure they are attached to the journal entry the tray reads, not only to the raw turn result.
- A server-side dry-run witness would let the preview promise faithfulness; without it the UI must say "preview - isolated copy" (see out of scope).
- Redaction: action ids, call ids and engine codes belong in the details disclosure; step rows read as plain descriptions plus entity labels.

## Accessibility

- Step status is text plus icon ("ready", "check", "will fail"), never colour alone; kept rows are labelled, not just tinted.
- The receipt is a structured list with headings and copyable plain text. `aria-live` announces the stopped step and the restore summary.
- Reordering is keyboard-operable with announced positions ("step 2 of 5"), and Escape leaves the compare panel returning focus to the receipt.
- Reduced motion: the receipt appears without unfolding; compare rows highlight in place. Sound is opt-in: a soft stack sound on send and a calm low tone on failure.
- At 360 px the step rows and the two-column compare panel become one column (field, then before -> after), with no horizontal overflow and 44 px Send/Retry targets. Axe must be clean with the receipt stage open.

## Player mental model and learnability

- **Prerequisites:** the student knows one action can fail and that a batch is several actions.
- **Likely misconception:** "A failed batch leaves the successful steps done." The failure receipt and compare panel correct it; today only an operator-facing chip hints at rollback.
- **First success:** sending a two-step batch and seeing one receipt for both.
- **Teaching order:** add steps -> preflight -> send -> success receipt -> intentional failure -> restore receipt -> compare.
- **Safe practice:** Practice mode; a failed batch is the lesson and the compare panel makes it visible.

## Usability risks

- **Partial progress hides after a failure** - prevention: the compare panel is part of the failure receipt; recovery: kept items are listed with links.
- **The UI promises a full rollback it cannot deliver** - prevention: the receipt only lists captured seams and names kept items; recovery: snapshot coverage is stated in a detail drawer.
- **A later step runs after a failure** - prevention: the receipt says "stopped at step N" from `failedIndex`; recovery: step ids in the compare panel prove none ran.
- **Trust risk - the before/after comparison uses a fresh run** - prevention: the compare panel states the same session and seed; recovery: the run id is shown.
- **Send is disabled by an unexplained red step** - prevention: the disabled button names the blocking step and its reason, one click away; recovery: fixing the step re-enables Send without losing the composition.
- **A kept item is read as restored** - prevention: kept rows are labelled "kept - not restored" and visually distinct; recovery: each links to its record.

## Emotional experience and pacing

- **Before:** efficiency - several chores in one motion.
- **During:** careful composition, with preflight as a safety rail; the current tray is fast but silent about risk.
- **After:** safety on failure - nothing half-done; satisfaction on success.
- **Peak and ending:** the peak is the failure receipt being honest; the ending is a clean retry. Remove the dread of "what did that leave behind?".
- The raw `call.name` on the receipt actively breaks the "well-kept office" fiction and should be removed first.

## Juice and feedback moments

- **Batch sent** (level 1): the step list collapses into one progress line; reduced motion: instant collapse; sound: a soft stack click, opt-in.
- **Batch succeeds** (level 2): the receipt checks off each step and the total settles; reduced motion: final receipt; sound: a short completion chime, opt-in.
- **Batch fails and restores** (level 2): the failing step is marked, restored rows flip back and kept rows stay highlighted; reduced motion: static rows with labels; sound: a low, calm tone, opt-in.
- Decision surfaces stay at level 1; no celebration for a rollback, however clean.

## Open questions

- Should batches be a Guided Farm verb, a Manual-only power tool, or both? Today the Plan tray is the Guided Farm approximation.
- How much of the snapshot's coverage should a student see by default versus in a drawer?
- Should a kept (unrestored) item block a retry until it has been reviewed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A failing step stops the batch and no later step runs.
- [ ] The failure receipt lists what was restored and what was kept.
- [ ] The UI never claims a rollback beyond what the snapshot captures.
- [ ] The before/after comparison is within the same session, not a fresh run.
- [ ] No raw tool name, action id, call code or JSON appears on a player surface; ids live in the details disclosure.
- [ ] Every step row states its expected effect and the send confirmation restates preflight counts and red reasons.
- [ ] The result is a receipt stage inside the tray - success or failure with restored and kept rows - not a toast after the tray closes.
- [ ] A test names rollback honesty: with a kept item the receipt lists it as kept and the UI never claims a full rollback.
- [ ] At 360 px the tray and compare panel have no horizontal overflow and controls meet 44 px targets.

## Core dependencies (out of scope)

- The engine owns the session snapshot, the restore and batch execution (`src/farmbench/runner/session-snapshot.ts:43`, `:123-124`); the UI displays the result and never simulates a rollback.
- Which mutable seams the snapshot captures is an engine property; the receipt can only enumerate what the engine reports.
- Tool error envelopes and the restore trigger are runner behaviour; the UI presents the failing step and its code only after translation.
- A server-side dry-run witness does not exist (`integrity-plan.ts:646-652`); making previews faithful and provable is an engine/runner change, not a client one.
