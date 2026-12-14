# Cross-enterprise batch rollback - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/54-cross-enterprise-rollback-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dispatcher already rolls a failed multi-call batch back as one transaction including grid state, idempotency keys and store checkpoints, and the plan tray can batch calls, but the dashboard shows only a generic batch failure; there is no batch ticket, rollback receipt, seam checklist, retry card or NAV/hash witness.

## What the prompt asks for

- The first enterprise really mints a lot, cash or receivable before the injected failure, so the drill is not vacuous.
- State, ledger, transcript and idempotency keys roll back together, including grid-map seams.
- No unbacked lot, dangling work order or half-written payable survives.
- A second attempt with a fresh idempotency key either completes exactly once or rejects with a specific code.
- A rolled-back batch leaves NAV and the canonical state hash identical to the pre-batch value.
- Teach why "the second step failed" does not mean "the first step didn't happen".
- A Batch ticket on the Work orders desk with two enterprise stages side by side (Mint and Consume), a "fail here" marker between them, a rollback receipt with every touched seam, and a retry button with a fresh key.
- The Integrity desk shows the invariant check and the NAV/hash witness before and after.
- Manual batch invoke with an idempotency key field and an injected-failure option.
- AI job view showing each handler, the minted output, the failure point and the compensating undo calls.
- A seam checklist: state, ledger, transcript, idempotency keys and grid-map seams, each restored or not.
- A retry card: old key marked retired, the new key, and the outcome.
- A witness footer: NAV, cash, lot count and canonical hash before and after.
- Empty state: "No batch has run yet. Start one to see its stages."
- Before commitment: the expected mint and the exact seams the rollback would restore.
- After commitment: "all seams restored" or the first one that was not, plus the unchanged witness.
- Amber warning for a retry with the old key (disabled) and for a leftover lot ("stranded output").
- Never hide a partially restored seam, a retried key, or a NAV drift smaller than a cent.
- Progressive unlocks: one enterprise abort -> second enterprise and retry -> grid seams and witness.
- Stage and seam status are icon + word + color, with signed amounts and units.
- The receipt is a copyable table with row headers, the retry key is text, and keyboard order follows stages, seams, then retry.
- Reduced motion: rollback lines appear at once; sound is opt-in.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| First enterprise mints before the failure | no | no | partial | `invokeBatch` runs calls in order (`dispatcher.ts:1675-1760`), so the mint really happens, but nothing records or shows it before the rollback discards it |
| Atomic undo across every seam | no | no | partial | `snapshotSessionMutable`/`restoreSessionMutable` restore run state, idempotency, transcript length, grid store, rollup cache and store checkpoint (`session-snapshot.ts:66-160`); no receipt is surfaced |
| No stranded output | no | no | no | No seam checklist; `truncateRunAfterImpl` deletes post-checkpoint rows (`run-store.ts:1077-1128`) but the outcome is invisible |
| Retry with a fresh key, exactly once | no | partial | no | Keys are content-addressed (`dispatcher.ts:900-920`) and the map is restored on rollback (`session-snapshot.ts:135`); there is no retry card or key lifecycle in the UI |
| NAV and hash identical after rollback | no | no | no | The restored `stateHash`/`navCents` are patched into results (`dispatcher.ts:1775-1800`), but `TurnResultView` has no witness (`protocol.ts:1231-1238`) |
| Batch ticket with Mint and Consume stages | no | no | no | No batch-ticket component; the processing wizard is a single lot-in form (`processing-batch-wizard.tsx:13-200`) |
| Seam checklist | no | no | no | The seams are restored inside `restoreSessionMutable` (`session-snapshot.ts:101-160`) and never listed |
| Rollback receipt | no | no | no | A failed call carries `reason: 'ROLLED_BACK'` and `rolledBack: true` in generic result data (`dispatcher.ts:1795-1818`) |
| Retry card | no | no | no | No key is ever shown to the player |
| Witness footer | no | no | no | No NAV, lot count or hash in the play HUD (`PlayScreen.tsx:450-461` shows cash, debt and NAV only as badges) |
| Empty state | no | no | no | No host screen exists |
| Pre-commit preview of mint and seams | no | partial | no | `PreviewResult` reports `stateChanged` and `changedSections` (`protocol.ts:1240-1248`), not a mint or a seam list |
| Never hide a partial seam, retried key or NAV drift | no | no | no | None of these values is rendered |
| Automation job shows handlers and undo calls | no | no | no | The job view is logs and a job list (`AIScreen.tsx:930-1010`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The rollback is real but silent: `restoreSessionMutable` restores every seam (`session-snapshot.ts:101-160`) and the envelope reports only a reason, a flag and an index (`dispatcher.ts:1795-1818`), with no seam list, mint detail or key lifecycle.
- There is no batch-ticket UI: the processing wizard is one lot and one stage (`processing-batch-wizard.tsx:13-200`), and the two-enterprise batch is assembled only through the plan tray (`plan-tray.tsx:1-122`; `plan.ts:15`).
- `ToolEnvelopeSummary.details` is a flat primitive map (`protocol.ts:1221-1229`), so a nested seam receipt could not travel even if the runner produced it.
- There is no NAV or canonical hash witness in play (`TurnResultView`, `protocol.ts:1231-1238`); the run bench shows them only after the fact (`RunDetail.tsx:276`).
- The retry key is internal (`dispatcher.ts:900-920`) with no "retired" or "fresh" state in the UI.
- The invariant check stays in the engine (`assertStateInvariants` in `dispatcher.ts`), with no verdict surface.
- `ROLLED_BACK` has no plain-language entry in `language.ts` (`CODE_TEXT` at `language.ts:4-31`), so the outer code reads generically and the reason appears only in raw details.
- The automation path has no per-handler view or autonomy label for a batch.

## Proposed UX

- **Batch ticket** card on the Work orders desk, opened when a plan contains more than one call across enterprises.
- **Stage pair**: Mint and Consume as two columns with handler, inputs and output, and a "fail here" marker the student can place between them.
- **Seam checklist** under the stages: state, ledger, transcript, idempotency keys and grid map, each with a restored/not-restored badge and the first un-restored seam expanded.
- **Rollback receipt**: the compensating calls in order, the minted lot with its amount, and the reversal line paired with it.
- **Retry card**: the old key struck through and marked "retired", the fresh key as copyable text, and the outcome ("completed once" or a specific refusal code).
- **Witness footer**: NAV, cash, lot count and canonical hash before and after, with a "no drift" or amber drift verdict.
- **Primary flow**: stage two enterprises in the plan tray -> open the ticket -> read the expected mint and seams -> place the failure marker -> confirm -> read the receipt -> retry with a fresh key -> compare the witness.
- **Pre-commit sheet**: what the first stage will create, what the undo must remove, and the exact seams the rollback would restore.
- **Empty state**: "No batch has run yet. Start one to see its stages."
- **Progressive disclosure**: first a one-enterprise abort with the mint and reversal; then the second enterprise and retry; last the grid-map seams and the witness footer.
- **Finding row**: a partially restored seam, a retried key or a sub-cent NAV drift is held amber with its amount until acknowledged.

## Data and server needs

- A structured batch receipt from `invokeBatch`: per-call `{ index, name, status, minted: { kind, id, amountCents? }, restored }`, plus `failedIndex`, `rollback: { seams: [{ name, restored }], idempotencyKey, keyState }` and `witness: { navCentsBefore, navCentsAfter, stateHashBefore, stateHashAfter }`.
- The receipt must be captured *before* `restoreSessionMutable` discards the intermediate state; today only the restored values survive (`dispatcher.ts:1775-1800`).
- Expose the checkpoint watermarks and the truncation outcome (`run-store.ts:1043-1128`) as part of that receipt.
- Expose the invariant verdict from `assertStateInvariants` as a word plus the first violation.
- Widen `ToolEnvelopeSummary` (`protocol.ts:1221-1229`) or add a dedicated batch view so the receipt is not flattened into primitives.
- NAV and hash remain engine authority; the route returns them and the UI never recomputes.
- No mutating route for the witness or the seam list.

## Accessibility

- Stage and seam status are icon + word + color ("restored", "not restored", "stranded").
- The witness shows signed amounts with units and a currency label; drift is a number plus the word "drift".
- The receipt is a real table with row headers and a copy control; the retry key is selectable text, not a color chip.
- Keyboard order follows stages, then seams, then retry, and the first un-restored seam receives focus.
- Reduced motion: rollback lines appear at once without a sweep; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** a batch can touch two enterprises, and a lot is an output of the first stage.
- **Likely misconception:** "the failure stopped everything, so the first step did not happen" - the drill shows the mint first and the undo after.
- **First success:** injecting a failure and seeing the minted lot reversed with a balanced ledger.
- **Teaching order:** mint -> abort -> rollback receipt -> stray seam -> retry -> witness.
- **Safe practice:** a scratch enterprise pair where every batch is disposable.

## Usability risks

- **The mint is invisible, so the test looks clean when it is vacuous** - prevention: the mint is shown before the failure marker; recovery: the receipt lists the reversal.
- **A stranded lot survives quietly** - prevention: the seam checklist includes lots and work orders; recovery: the witness counts them.
- **Trust risk - the retry looks successful but posted twice** - prevention: the retry card shows one completion at most; recovery: the ledger and witness show duplicates.
- **A grid-map seam is forgotten** - prevention: it is a named row in the checklist; recovery: the invariant check names the cell.

## Emotional experience and pacing

- **Before:** confidence in the batch.
- **During:** a jolt at the injected failure, then attention as the undo runs.
- **After:** relief when everything restores; concern at the first seam that does not.
- **Peak and ending:** the peak is the receipt showing the mint and its reversal paired; the ending is the witness at identical. Remove the fear of retrying - a fresh key is safe.

## Juice and feedback moments

- **Mint posts** (level 1): the first stage fills with its output and amount; reduced motion: final values; sound: none.
- **Rollback completes** (level 2): the seam rows settle restored one by one and the witness closes to identical; reduced motion: rows appear restored; sound: one soft rewind tone, opt-in.
- **Stranded output or double post - a finding** (level 3): the seam or ledger row is held amber with its amount until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should a student see the compensating calls, or only their effect?
- Which enterprise pair is the clearest first example of a cross-enterprise batch?
- How small a NAV drift should the witness surface - a cent, or a fraction?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The first enterprise demonstrably mints a lot, cash or receivable before the failure.
- [ ] State, ledger, transcript, idempotency keys and grid seams all roll back together.
- [ ] No unbacked lot, dangling work order or half-written payable survives.
- [ ] A retry with a fresh key completes once or rejects with a specific code.
- [ ] NAV and the canonical hash are identical to the pre-batch values.

## Core dependencies (out of scope)

- Batch dispatch and compensating undo are runner authority (`dispatcher.ts:1675-1818`; `session-snapshot.ts:66-160`); the UI shows the receipt.
- Ledger balance and NAV are engine authority (`engine/ledger.ts`; `engine/scoring.ts`); the UI shows the witness and never recomputes it.
- Invariant checks are engine authority (`engine/state/invariants.ts`); the UI reports the first violation.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The rollback is real but silent: `restoreSessionMutable` restores every seam (`session-snapshot.ts:101-160`) and the envelope reports only a reason, a flag and an index (`dispatcher.ts:1795-1818`), with no seam list, mint detail or key lifecycle.
  - There is no batch-ticket UI: the processing wizard is one lot and one stage (`processing-batch-wizard.tsx:13-200`), and the two-enterprise batch is assembled only through the plan tray (`plan-tray.tsx:1-122`; `plan.ts:15`).
  - `ToolEnvelopeSummary.details` is a flat primitive map (`protocol.ts:1221-1229`), so a nested seam receipt could not travel even if the runner produced it.
  - There is no NAV or canonical hash witness in play (`TurnResultView`, `protocol.ts:1231-1238`); the run bench shows them only after the fact (`RunDetail.tsx:276`).
  - The retry key is internal (`dispatcher.ts:900-920`) with no "retired" or "fresh" state in the UI.
  - The invariant check stays in the engine (`assertStateInvariants` in `dispatcher.ts`), with no verdict surface.
  - `ROLLED_BACK` has no plain-language entry in `language.ts` (`CODE_TEXT` at `language.ts:4-31`), so the outer code reads generically and the reason appears only in raw details.
  - The automation path has no per-handler view or autonomy label for a batch.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
