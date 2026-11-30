# Stage 4 — Treatment (IPM scout farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`spray_field` then `activate_work_order`: product inventory/rate units, applicator and WPS gates, label constraints, setup/coverage efficacy, under-dose resistance, completion settlement, rejection recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Spray booking at `registry-work-orders.ts:1411`; activation at `registry-work-order-activation.ts:129`. | source-verified |
| Reachable | Booking applies label checks (`:1645,1667`); activation rechecks at `:736`. | source-verified |
| Executed | `applySprayWorkOrder:970` → `applySprayWorkOrderCore:534` consumes inventory, computes `sprayCoverageEfficacy:214`. | source-verified |
| Effective | Resistance persistence via `fieldMoaResistance:300` / `resistanceFactorAfterSpray:1527`; threshold gate unscoped (M-40-3). | source-verified |
| Observable/recoverable | Rejection codes identify label/WPS/threshold gaps with enabling tools. | source-verified |
| Settled/durable | Completion posts once; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Queued order activates when qualified; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `spray_field(fieldId, productId, rate, ...)` → proposed work order; `activate_work_order(workOrderId)`.
- **Registration/availability:** work-order registry entries; `TOOL_REGISTRY:579`.
- **Handler:** `registry-work-orders.ts#createSprayWorkOrder:1411`; `registry-work-order-activation.ts:129`.
- **Engine mutation:** `crop-operations.ts#applySprayWorkOrder:970`, `#applyFieldOperationCompletion:1208`; inventory consumption and efficacy.
- **Scheduler/Night caller:** scheduler completes active orders; activation is the gate.
- **Persisted state/invariants:** work orders, resistance markers; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`; label/threshold enabling tools.
- **Ledger/NAV:** `postLedgerEntry:141` charges spray completion once.
- **Exact symbols:** `src/farmbench/tools/registry-work-orders.ts:1411,1645,1667`; `src/farmbench/tools/registry-work-order-activation.ts:129,736`; `src/farmbench/tools/work-order-label-checks.ts:91,514`; `src/farmbench/tools/registry/field-work-resistance.ts:102`; `src/farmbench/engine/crop-operations.ts:534,970`.

## Positive path
Scout above threshold, book and activate a label-valid spray; assert efficacy/resistance effects and one charge.

## Negative / guard path
Spray after a below-threshold scout for a different pest; assert current gate blocks it (M-40-3) and that the proposed fix would scope by target.

## Findings raised in this stage
M-40-3 (Medium; `scoutingApplicable` mitigation fixed).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`. Historical stage analysis above is retained; no runtime probe was run.
