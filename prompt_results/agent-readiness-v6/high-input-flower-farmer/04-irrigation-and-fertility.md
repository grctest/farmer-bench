# 04 — Irrigation and fertility

## Scope

`schedule_irrigation`, `schedule_fertigation`, and normal work-order completion; water and fertilizer charges, `applyCropWorkOrderCompletion`, label/REI gates, weather windows, and whether paid inputs change live quality/yield factors rather than only logs.

## Audit header

- Seed: `--seed 1` (recorded, not executed)
- Ruleset: `realism_v1`
- Opening: 40-acre Home place, standard opening fleet (no irrigation pivot), no active water right in the derived opening state
- Horizon: 365 days
- Probe: none; source-verified only

## Evidence matrix

| Gate | Result | Source trace | Evidence class |
|---|---|---|---|
| Exposed | Pass | `schedule_irrigation` and `schedule_fertigation` each have one admitted `cropAnimalExpansionToolEntries` entry, phase `M/A/E`, no placeholder. Generated schemas admit `field_id`, `mm`, and (for fertigation) `product_id`/`rateLbPerAcre`; validation expands aliases. | source-verified |
| Reachable | Pass with prerequisites | Both tools call `createIrrigateWorkOrder` and/or `createFertilizerWorkOrder`. A runnable irrigation pivot and water right are required; the opening fleet has no pivot (catalog `irrigation_pivot` costs 12,000,000c with 28-day lead) and the agent must acquire a water right. The tools return the enabling path. | source-verified |
| Executed | Pass in source | `createIrrigateWorkOrder` creates an `irrigate_field` order, is validated by `assertIrrigationOrderGates`, and passes through `maybeActivateCropWorkOrder`. `schedule_fertigation` creates both orders and rolls back the irrigation order if the fertilizer order cannot be committed. | source-verified / not re-probed |
| Effective | Pass in source | `applyIrrigateCompletion` adds retained soil water, consumes water rights, posts electricity, records `irrigationEvents`, and can flag over-allocation; `applyFertilizerWorkOrder` consumes fertilizer inventory, applies soil nutrients, acidifies N, and updates soil state. Agronomy reads both in the Night quality/yield path. | source-verified |
| Observable | Pass | Field status/observation expose soil water, crop stage, pending work orders, notices and enabling tools; irrigation capacity clamps and pivot uniformity produce explicit notices. | source-verified |
| Recoverable | Pass | Missing water right returns `NO_WATER_RIGHT` with `buy_water_right`; a failed burst/well/pump returns repair hints; capacity and profile failures name the enabling tool. | source-verified |
| Settled and durable | Pass | Work-order completion is persisted once; `applyCropWorkOrderCompletion` dispatches to `applyIrrigateCompletion` and `applyFertilizerWorkOrder`; ledger postings use the order completion clock. | source-verified |

## Complete stage trace

| Public tool/action | Schema / registration | Availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `schedule_irrigation` | `cropAnimalExpansionToolEntries`; phase `M/A/E`; generated schema admits `fieldId/field_id` and `mm` | Requires a field, runnable irrigation equipment and a valid water right at order creation | `createIrrigateWorkOrder` → `assertIrrigationOrderGates` checks failed well/pump, permit feasibility, setback; creates `irrigate_field` work order. `maybeActivateCropWorkOrder` binds or queues. | Scheduler completes the order; `applyCropWorkOrderCompletion` calls `applyIrrigateCompletion` | Water right usage, field soil water, irrigation events and `workOrders` persist; over-allocation records a compliance violation | Field/observation water status; `IRRIGATION_CAPACITY_CLAMPED`, `IRRIGATION_OVERAPPLICATION`, pivot and setback notices; enabling tool `buy_water_right` | Electricity debit to `utilities`, cash credit at completion; water right volume consumed | `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, `#maybeActivateCropWorkOrder`; `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `engine/water-rights.ts#applyIrrigateCompletion` | source-verified |
| `schedule_fertigation` | `cropAnimalExpansionToolEntries`; phase `M/A/E`; generated schema admits `fieldId/field_id`, `productId/product_id`, `rateLbPerAcre`, `mm` | Requires valid field, irrigation order success, and a valid fertilizer product/rate | Calls `createIrrigateWorkOrder` then `createFertilizerWorkOrder`; if fertilizer fails or is not persisted, returns the original state with `irrigationOrderRolledBack: true`. | Scheduler completes both work orders; `applyCropWorkOrderCompletion` handles each | Both orders, water state, fertilizer inventory and soil state persist; split atomicity is enforced by returning original state on failure | Response includes both order ids/statuses; field status and pending work orders show both | Irrigation electricity at completion; fertilizer cost is recognized when the fertilizer lot is consumed | `src/farmbench/tools/registry/crop-animal-expansion.ts#scheduleFertigation`; `tools/registry-work-orders.ts#createFertilizerWorkOrder` | source-verified |
| Normal completion (`applyCropWorkOrderCompletion`) | Internal completion path, scheduler-triggered | Order must hold a runnable binding or be promoted | Dispatches `fertilize_soil` to `applyFertilizerWorkOrder` and `irrigate_field` to `applyIrrigateCompletion` | Scheduler run loop / Night completion | `applyFertilizerWorkOrder` consumes inventory and posts a `fertilizer`/`inventory` ledger entry; `applyIrrigateCompletion` posts `utilities`/cash. Soil water/nutrients are read by agronomy and influence crop quality/yield. | Field/observation reads reflect the changed soil water/nutrients; completion can emit failure notices | Fert charges are recognized through inventory consumption; irrigation energy is a cash utility expense | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` | source-verified |

## Weather, label, and REI checks

- `schedule_irrigation` is gated by the work-order window and the irrigation feasibility/setback gates; it does not add a pesticide label or REI gate because it is not a pesticide application.
- `schedule_fertigation` uses the fertilizer work-order path, which validates product/rate/inventory and completion effects; label/REI gates for spray products live in the separate `spray_field` path and are not part of this fertilizer tool.
- The water-depth and soil-moisture effects are persisted in `field.soil.waterMm` and `water.irrigationEvents`, and are consumed by the agronomy tick; they are not log-only.

## Stage findings

No new loop-blocking defect was found in this stage beyond the candidate discovery gap in F-11 (the opening `get_profit_levers` surface does not expose a dedicated irrigation lever or the 12,000,000c irrigation-pivot requirement).

## Stage verdict

**Functional source path — source-verified, not runtime-probed.** The order, cost, physical gate, completion mutation, and soil/water readback chain is present and has live callers. The capital prerequisite is substantial at opening scale.
