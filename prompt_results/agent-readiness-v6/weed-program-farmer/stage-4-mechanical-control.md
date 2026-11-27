# Stage 4: Mechanical control — weed-program farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

`start_work_order operation=weed tool=weeder|hoe` plus activation; attachment binding, weed-stage/crop eligibility, partial efficacy, failed-pass seed spread, labour/fuel/wear charges and duplicate billing.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `tools/registry-work-orders.ts#createOperationWorkOrder`, `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Provider schema / fallback | `operation`, `tool`, `attachmentId`, `acres` keys registered | source-verified |
| Dispatcher validation | `application-constraints.ts#weedToolDecision` checks tool/attachment against weed stage and crop | source-verified |
| Handler | `crop-operations.ts#applyFieldOperationCompletion` mutates seedbank on completion | source-verified |
| Engine mutation | `agronomy.ts#weedCompletionCharges` (412) charges the resolved implement once per completed order | source-verified |
| Scheduler / Night caller | Caller at `agronomy.ts:1616`; `lastProgressTick` bounds one charge per completion | source-verified |
| Persisted state / invariants | Ledger memo dedupe and order status gating | source-verified |
| Observation / alert | `get_work_orders` exposes queued/runnable state | source-verified |
| Ledger / NAV / scoring | Labour/fuel/wear debits posted once; seedbank effect reaches grade | source-verified |

## Positive path

A bound weeder on a small-weed field charges the implement-appropriate cost and reduces the seedbank; a failed large-weed pass spreads escapes.

## Negative / guard path

Ineligible tool/stage returns a specific rejection before booking.

## Exact source citations

- `src/farmbench/engine/agronomy.ts#weedCompletionCharges`, `weedToolForOrder`
- `src/farmbench/engine/application-constraints.ts#weedToolDecision`
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-41-1 (Medium):** `weedCompletionCharges` suppresses a charge when any ledger posting memo contains `(<order.id>)` (`agronomy.ts:426-428`). A substring match on an unrelated memo can suppress a legitimate pass charge; use a dedicated marker id like the guarantee-fee pattern in `finance-credit.ts`.
