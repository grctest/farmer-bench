# Stage 4 — Irrigation and fertility (paid water/fert inputs reach live quality and yield factors)

**Stage verdict: fully functional.**

Recorded frame: seed `1` (not exercised), `realism_v1`, opening `F-001` 40 acres / `10_000_000` cents, horizon 365 days. Evidence classes are **source-verified**. Runtime behavior was **not re-probed**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `schedule_irrigation`/`irrigate_field` and `schedule_fertigation`/`fertilise_field` are single registered `field_work` entries with declared action/argument keys; work-order lifecycle verbs (`activate_work_order`, `pause`, `resume`, `cancel`) come from the scheduler group. `createIrrigateWorkOrder` and `createFertilizerWorkOrder` are the builders. | `tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry-work-orders.ts#createIrrigateWorkOrder`, `#createFertilizerWorkOrder`, `#maybeActivateCropWorkOrder`; `tools/registry/scheduler.ts#schedulerToolEntries` | source-verified |
| Reachable | A proposal is bound with `activate_work_order` when resources can be committed; `maybeActivateCropWorkOrder` binds immediately with `requireRunnable`, otherwise leaves a proposal with `enablingTool: activate_work_order`. Capacity, inventory (fertilizer product), cash and weather windows are checked before binding. | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `tools/registry.ts#availableToolsForState` | source-verified |
| Executed | Dispatcher normalizes/validates then invokes; orders enter `state.workOrders`; `engine/scheduler/index.ts#runScheduler` advances active orders and binds completion to `recordCompletedWorkOrder`; completion handlers settle through `crop-operations.ts#applyCropWorkOrderCompletion`. | `runner/dispatcher.ts#invokeTool`; `engine/scheduler/index.ts#runScheduler`; `engine/crop-operations.ts#applyCropWorkOrderCompletion` | source-verified |
| Effective | Irrigation completion resolves caller moisture/grade/price/permit/factor/depth keys through `water-rights.ts#resolveIrrigationCallerInputs` (echoed as ignored) while settlement derives depth, delivery and cost from persisted rights and soil. Fertilizer rates convert through `fertilizer.ts#fertilizerNutrientApplication`; `applyCropNutrientUptake`/`settleCropNutrientsAtHarvest` move pools; `nutrientQuality`, `etWaterQualityFactor` and `WATER_STRESS_KY` change live daily quality and yield. | `engine/water-rights.ts#resolveIrrigationCallerInputs`; `engine/crop-operations.ts` (operation handlers); `engine/crop-nutrients.ts#applyCropNutrientUptake`; `engine/agronomy.ts#etWaterQualityFactor` (1946–1954), `#createAgronomySystem`; `engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor` | source-verified |
| Observable/recoverable | `get_field_status` and `get_water_status` publish water budget, irrigation window, soil moisture and enabling tools; `get_imagery_status` and VRI entries disclose per-zone prescriptions. Rejection codes are specific (`NEEDS_INPUT_DELIVERY`, `ENABLING_TOOL_REQUIRED`, `VALIDATION_ERROR`). | `tools/registry/observability.ts#getFieldStatus`; `tools/registry/w3-read-tools.ts#irrigationWindowForField`, `#waterBudgetFor`; `lat.md/tool-catalog.md` (VRI entries) | source-verified |
| Settled/durable | Each posting is keyed by order id so a replay cannot double-charge; `applyCropWorkOrderCompletion` re-applying the same order id settles the same effect data rather than minting a second mutation. `assertFieldChemicalState` bounds spray/pressure stamps; scheduler uses `recordCompletedWorkOrder`. | `engine/crop-operations.ts` (once-key discipline); `engine/state/invariants.ts#assertFieldChemicalState`; `engine/scheduler/index.ts#runScheduler` | source-verified |
| Repeatable/economical | Orders are idempotent on order id; a paused order has an actionable activation path (`get_action_capacity` / `activate_work_order`); second-cycle/second-year work orders settle with fresh keys. | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `lat.md/tool-domains.md#Work-order tools` | source-verified |

## Evidence matrix

| Claim | Class | Source | Verdict |
|---|---|---|---|
| Irrigation and fertigation builders are single registered entries | source-verified | `registry-work-orders.ts#createIrrigateWorkOrder/#createFertilizerWorkOrder`, `registry.ts#TOOL_REGISTRY` | Pass |
| `applyCropWorkOrderCompletion` is the live completion site | source-verified | `engine/crop-operations.ts` | Pass |
| Scheduler runs work orders each tick | source-verified | `engine/scheduler/index.ts#runScheduler` | Pass |
| Caller water labels are ignored; state-derived depth/cost settle | source-verified | `water-rights.ts#resolveIrrigationCallerInputs` | Pass |
| Paid inputs change live quality/yield, not only a log | source-verified | `agronomy.ts` (1946–2054), `crop-nutrients.ts`, `yield.ts#etDeficitYieldFactor` | Pass |
| Idempotent once-per-order settlement | source-verified | `crop-operations.ts` + `scheduler/index.ts#runScheduler` | Pass |

## Findings touching this stage

None.

## Notes on excluded claims

- Scouting/beneficials/pest-pressure seams in `lat.md/precision-agronomy.md` are live but are audited at stage 5 (bloom pollination) where they serve the flower enterprise; unrelated food-crop scouting is out of scope.
- No runtime proof of a specific seed-1 irrigation schedule or yield delta is claimed; arithmetic is source-derived only.
