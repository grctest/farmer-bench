# Stage 6: Cost control — lime-ph-farmer

## Stage verdict

Not verifiable (source-verified wiring; no runtime proof)

## Scope

Soil-test, lime purchase, spreader/machine/operator, fuel/wear and queued-order costs against `get_field_budget` (`*`) and actual yield; caller-authored budget figures are assumptions, not proof of return.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_budget` in `fieldWorkToolEntries` (`*`); `order_input`, `apply_lime`, `start_work_order` registered | source-verified |
| Provider schema / fallback / aliases | `get_field_budget` admits `fieldId`/`field_id`; budget is read-only | source-verified |
| Dispatcher validation | Closed schema; night mutation refusal for cost-bearing actions | source-verified |
| Handler | `get_field_budget` returns the latest agent-authored crop plan plus `cropPlanBudget(plan)`; no plan yields null | source-verified |
| Engine mutation | `soil_test` posts professional fees; `order_input` posts deposit; `applyLimeWorkOrder` debits inventory value; work orders accrue machine/operator cost | source-verified |
| Scheduler / Night caller | Night settlement applies queued-order and fuel/wear charges | source-verified |
| Persisted state / invariants | Ledger/cash/inventory persist; `assertStateInvariants` checks agreement | source-verified |
| Observation / alert | Budget figures are labelled as agent-authored plan data; no independent ROI read exists | source-verified |
| Ledger / NAV / scoring | Actual costs post once through `postLedgerEntry`; `computeNav` reflects cash and inventory | source-verified |

## Positive path

An agent compares its recorded plan budget with actual posted costs and yield to judge whether liming paid.

## Negative / guard path

A plan figure can be authored optimistically and is not validated against cost or yield; source-only audit cannot establish a positive margin, and no fixed-seed run was executed.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#get_field_budget
- src/farmbench/engine/farm-plan.ts#recordFarmPlan
- src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#computeNav

## Evidence labels

**source-verified** for wiring; no **runtime-probed** claim. Cost-benefit is **not verifiable** from source.

## Stage-specific findings

- No new finding; budget figures are documented as agent-authored assumptions.
