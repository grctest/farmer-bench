# Stage 6 - Cost control

Goal: reconcile soil-test, lime purchase, spreader/machine/operator, fuel/wear and queued-order costs against `get_field_budget` and actual yield; caller-authored budget figures are assumptions, not proof of return.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Cost | Evidence | Class |
|---|---|---|
| Soil test | 1,500c per composite (`src/farmbench/engine/soil-test.ts#SOIL_TEST_COST_CENTS_PER_COMPOSITE`) | source-verified |
| Lime purchase | `order_input` prepaid cost at the catalog per-ton price (`src/farmbench/engine/input-market.ts:930-1017`) | source-verified |
| Spreader/machine | work-order dispatch posts fuel and wear (`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`) | source-verified |
| Operator | owner hours or worker wages through the labour pass | source-verified |
| Queued order | a proposed order charges no seed/lime until bound; lime tons are consumed only at completion | source-verified |
| Inventory double-book | no reservation at booking, so a second order can commit the same tons and fail at completion (F-LP-04) | source-verified |
| Field budget | `get_field_budget` reads recorded crop-plan budgets (`src/farmbench/engine/crop-plan.ts#recordCropPlan`, `#cropPlanBudget`), caller-authored assumptions | source-verified |
| Expected pH delta | overstated on zone-scoped orders (F-LP-03) | source-verified |
| Yield return | harvest settlement and market sale (`src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/markets.ts#sellSpotLot`) | source-verified |

## Trace

Spend: test fee + lime prepaid + machine fuel/wear + operator. Return: pH-driven sufficiency -> stand quality -> harvest quantity/grade -> sale. `get_field_budget` is an assumption record, not a settlement read. The zone pH estimate an agent uses to size the spend is overstated by `1/treatedShare` (F-LP-03).

## Verdict

Functional with an overstated estimate (source-verified).
