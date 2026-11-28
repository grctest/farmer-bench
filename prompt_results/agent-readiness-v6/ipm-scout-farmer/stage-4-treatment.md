# Stage 4 — Treatment

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`spray_field` then `activate_work_order`; product inventory/rate units, applicator/WPS gates, label constraints, efficacy, resistance, completion settlement, rejection recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | spray/work-order tools registered once. | source-verified |
| Reachable | booking + activation gates. | source-verified |
| Executed | `applySprayWorkOrder` settles; label checks block. | source-verified |
| Effective | inventory/efficacy/resistance consumed. | source-verified — M-40-3 |
| Observable/recoverable | specific block codes; queued recovery. | source-verified |
| Settled/durable | one completion settlement. | source-verified |
| Repeatable/economical | rejection non-destructive. | source-verified — M-40-3 |

## Complete trace
- **Tool/action and schema:** `spray_field`, `activate_work_order`.
- **Handler:** `registry-work-orders.ts#createSprayWorkOrder`; `registry-work-order-activation.ts#activateOperationWorkOrder`; `work-order-label-checks.ts#applySprayLabelChecks`.
- **Engine mutation:** `crop-operations.ts#applySprayWorkOrder:970`; `crop-interventions.ts#sprayCoverageEfficacy`.
- **Scheduler/Night caller:** `crop-completion.ts:2662`.
- **Persisted state/invariants:** `agronomy.ts#fieldMoaResistance`; `application-constraints.ts#resistanceFactorAfterSpray`.
- **Observation/alert:** label notices.
- **Ledger/NAV:** product cost posted once.
- Exact symbols: src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock:101; src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks; src/farmbench/engine/crop-operations.ts#applySprayWorkOrder:970.

## Positive path
Scout above threshold, book and activate a label-clean spray; assert completion.

## Negative / guard path
Book after a below-threshold scout for another pest; assert no cross-pest block (currently fails: M-40-3).

## Findings raised in this stage
M-40-3 (Medium; no-profile-crop mitigation fixed).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
