# Stage 4 — Mechanical control (weed-program farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`start_work_order operation=weed tool=weeder|hoe` plus activation: attachment selection, weed-stage/crop eligibility, partial efficacy, failed-pass seed spread, labour/fuel/wear charges, duplicate completion billing.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `start_work_order` weed operation registered once. | source-verified |
| Reachable | `weedToolDecision:733` and activation eligibility gates. | source-verified |
| Executed | `createOperationWorkOrder:290` → `activateOperationWorkOrder:129` → `applyFieldOperationCompletion:1208`. | source-verified |
| Effective | Seedbank mutation and charges via `weedCompletionCharges:411`; memo-substring dedupe M-41-1. | source-verified |
| Observable/recoverable | Rejection codes identify tool/stage ineligibility with enabling tools. | source-verified |
| Settled/durable | Charges/order ids persist; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Duplicate completion charge suppressed (over-broadly) at `agronomy.ts:420-424`. | source-verified |

## Complete trace
- **Tool/action/schema:** `start_work_order(operation=weed, tool=weeder|hoe, fieldId, ...)`, `activate_work_order`.
- **Registration/availability:** work-order registry; `TOOL_REGISTRY:579`.
- **Handler:** `registry-work-orders.ts#createOperationWorkOrder:290`; activation at `registry-work-order-activation.ts:129`.
- **Engine mutation:** `crop-operations.ts#applyFieldOperationCompletion:1208`; `agronomy.ts#weedCompletionCharges:411` charges via `WEED_TOOL_ECONOMICS` (`application-constraints.ts:1428`).
- **Scheduler/Night caller:** scheduler completion is live.
- **Persisted state/invariants:** orders, seedbank, ledger memos; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** `postLedgerEntry:141`; one charge per completed pass intended, memo substring used today.
- **Exact symbols:** `src/farmbench/engine/agronomy.ts:411,420-424`; `src/farmbench/engine/application-constraints.ts:733,1428`; `src/farmbench/engine/crop-operations.ts:1208`.

## Positive path
Book and activate an eligible weeder pass; assert one charge and real seedbank decline.

## Negative / guard path
An unrelated ledger posting containing `(<order.id>)` suppresses a legitimate charge (M-41-1); re-running the same completion still posts no second charge (guard works).

## Findings raised in this stage
M-41-1 (Medium).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — M-41-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/application-constraints.ts#weedChargeMemo`, `src/farmbench/engine/application-constraints.ts#WEED_CHARGE_MEMO_MARKER`, `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`. Historical stage analysis above is retained; no runtime probe was run.
