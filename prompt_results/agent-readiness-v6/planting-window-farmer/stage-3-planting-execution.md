# Stage 3 - Planting execution

Creating, activating and completing a planting work order with real seed units, machine and operator; queued vs bound seed consumption and intended planting day. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `plant_field` registered once in the field-work group (`*`) | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified | Pass |
| Creation | `createPlantingWorkOrder` validates the crop/variety, field, seed inventory and trafficability, then selects the zoned or legacy path | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder` | source-verified | Pass |
| Queued vs bound | Without `requireRunnable` the order is a proposal carrying `workOrderId`, status and an `activate_work_order` hint; with it, chargeable work binds immediately | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified | Pass |
| Activation | `activateOperationWorkOrder` re-derives capacity resources from state and checks machine/implement capabilities, so a queued order only becomes runnable with real resources | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified | Pass |
| Seed consumption | Seed is consumed at planting completion (from inventory), not at proposal; a queued order that never activates does not consume seed twice | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder` | source-verified | Pass |
| Intended day | The order carries the intended planting day into the stand's `plantingDay`, which the timing curves and replant advice read | `crop-completion.ts#applyCropWorkOrderCompletion`; `observability.ts#getReplantAdvice` | source-verified | Pass |
| Establishment | Planting fitness/population factors are stamped on the stand and consumed by yield/quality | `src/farmbench/engine/crop-zones.ts`; `src/farmbench/engine/crop-quality.ts` | source-verified | Pass |
| Caller overrides | `finalPlantingOverride` is rejected in both paths; other caller values are echoed per the ignored-argument policy | `registry-work-order-planting.ts:1277-1288,1759-1773` | source-verified | Pass |
| Rollback | A rejected order leaves no work order, no seed consumption and no cash change; batch invocation rolls back on first failure | `createPlantingWorkOrder` rejection paths; `src/farmbench/runner/dispatcher.ts#invokeBatch` | source-verified | Pass |

## Notes

- Seed is not paid for at proposal time: the proposal returns before completion, and completion is the single consuming step (source-verified).
- Activation is the gate that turns a queued order into runnable work with qualified resources (source-verified).
