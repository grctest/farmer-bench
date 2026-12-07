# Stage 4 - Mechanical control

`start_work_order operation=weed tool=weeder|hoe` plus activation, implement
selection, stage eligibility, partial efficacy, failed-pass seed spread, costs
and duplicate billing.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:386`), `activate_work_order`. |
| Reachable | pass | Needs a machine/attachment and labour. |
| Executed | pass | Activation completes the order; `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1533`) settles. |
| Effective | partial | Tool/stage efficacy is computed, but seedbank escape suppression is binary and ignores efficacy (F-41-2). |
| Observable/recoverable | pass | `HOE_NON_ROW_CROP` / `WEED_TOO_LARGE_FOR_MECHANICAL` are coded, non-destructive refusals (`src/farmbench/engine/application-constraints.ts:923-938`). |
| Settled/durable | pass | Charges post once via structured order-id tags (`src/farmbench/engine/agronomy.ts:734-812`). |
| Repeatable/economical | partial | Labour/fuel/wear costs are real; efficacy feedback into the bank is not. |

## Trace

- Public tool/action and schema: `start_work_order {operation: 'weed', tool, fieldId}`; `activate_work_order`.
- Registration/availability: provider-visible; attachment resolution from the owned fleet (`weedToolForOrder`, `application-constraints.ts:997`).
- Handler: `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (`:386`).
- Engine mutation: field operation completion; seedbank via `advanceWeedSeedbank`.
- Scheduler/Night caller: weed charges at Night (`src/farmbench/engine/agronomy.ts:2156`).
- Persisted state/invariants: order `configuredAttachmentId`, `acres`; ledger `orderIds` tags.
- Observation/alert: completion report.
- Ledger/NAV: `src/farmbench/engine/agronomy.ts#weedCompletionCharges` (`:770`), `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` (800/1,400/2,800 cents per acre).
- Source symbol: `src/farmbench/engine/application-constraints.ts#weedToolDecision` (`:911`).
- Evidence class: source-verified.

## Notes

The tool resolves the implement from persisted bindings, not the caller string
(`weedToolForOrder`, `application-constraints.ts:988-997`), which closes the
"upgrade a weeder into a hoe by argument" hole. A weeder on medium weeds is
allowed at 0.55 efficacy (`:954-959`), so escapes are expected - but the
seedbank update treats any completed pass as "not escaped" without consulting
that efficacy (F-41-2).
