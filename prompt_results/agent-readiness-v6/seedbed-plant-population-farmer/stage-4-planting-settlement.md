# Stage 4: Planting settlement — seedbed-plant-population-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`machine_id`/`machineId` and `operator`/`operatorId`/`operator_id` activation, automatic binding/queueing through `maybeActivateCropWorkOrder` and `bindRunnableCropWorkOrder`, seed charged only for a bound order, `applyCropWorkOrderCompletion` → `createCropStand`, inventory debit, establishment factors and work-order status.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `plant_field` (`*`); `activate_work_order`/`start_work_order` in `schedulerToolEntries` (`M/A/E`) | source-verified |
| Provider schema / fallback / aliases | Dispatcher required alternatives plus `machine_id`/`machineId`, `operator`/`operatorId`/`operator_id` | source-verified |
| Dispatcher validation | Night mutations refused; closed schema validates setup keys | source-verified |
| Handler | `createOperationWorkOrder` books `plant` with effect data; `maybeActivateCropWorkOrder` activates or queues | source-verified |
| Engine mutation | `isBoundWorkOrder` requires status `active`/`reserved` before seed debit; `applyCropWorkOrderCompletion` creates the stand and posts the seed expense once | source-verified |
| Scheduler / Night caller | `runScheduler` promotes queued orders when machine/operator capacity binds; Night completes the stand | source-verified |
| Persisted state / invariants | `workOrders`, `field.cropStand`, `inventory`, `ledger` persist; `assertStateInvariants` checks cash/ledger | source-verified |
| Observation / alert | `buildObservation` exposes queue/activation status and enabling tools | source-verified |
| Ledger / NAV / scoring | Proposed orders are not valued; a queued order is not charged until bound; `computeNav` values completed stands | source-verified |

## Positive path

Passing machine and operator activates the order, debits seed from matching lots (or posts provisional cash once), and creates a stand whose establishment factors reflect the setup.

## Negative / guard path

A `QUEUED` order defers the seed charge; a `proposed` order is never run or charged; `FIELD_CROP_WORK_PENDING`, `INSUFFICIENT_FUNDS`, trafficability and frost gates leave state unchanged. No runtime proof of activation success is claimed.

## Exact source citations

- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder#isBoundWorkOrder
- src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder#maybeActivateCropWorkOrder
- src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder
- src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder
- src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion
- src/farmbench/engine/phenology.ts#createCropStand
- src/farmbench/engine/scheduler/index.ts#runScheduler

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- No new finding unique to this stage.
