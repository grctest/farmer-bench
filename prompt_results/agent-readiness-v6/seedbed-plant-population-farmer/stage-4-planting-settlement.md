# Stage 4 - Planting settlement

Goal: explicit machine/operator binding or automatic binding/queueing through `maybeActivateCropWorkOrder` and `bindRunnableCropWorkOrder`; seed charged only for a bound order; `applyCropWorkOrderCompletion` into `createCropStand`, inventory debit, establishment factors and work-order status.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` order 11, phase `*` (mutation blocked at Night) | source-verified |
| Binding | explicit machine/operator or auto-bind; only one supplied is `VALIDATION_ERROR` (`field-work.ts:296-298`); `bindRunnableCropWorkOrder` (`src/farmbench/tools/registry-work-order-zones.ts:269-470`) tries catalog-capable pairs | source-verified |
| Queue fallback | `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:2615-2635`) annotates `workOrderId`, `workOrderStatus`, `enablingTool: activate_work_order` | source-verified |
| Activation gate | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` re-derives capacity and checks machine/implement capability | source-verified |
| Seed charged on bind | scheduler posts seed expense once when a queued order first binds (`src/farmbench/engine/scheduler/index.ts#runScheduler`) | source-verified |
| Completion | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` -> `applyPlantCompletion` -> `src/farmbench/engine/phenology.ts#createCropStand` (`:380-425`) | source-verified |
| Inventory debit | whole-field: consume only when full seed is in stock, else provisional cash expense (`registry-work-order-planting.ts:434-461`) - F-SP-04; zoned: `consumeSeedInventoryForPlantOrder` after a full-stock gate (`:2149-2175`) | source-verified |
| Establishment | `plantingSeedbedFactor`, population, frost gate, seed quality folded into stand yield potential (`crop-completion.ts:1009-1047`) | source-verified |
| Work-order status | `markPlantingSeedSettled` on a bound order (`registry-work-order-planting.ts:2202-2206`) | source-verified |
| Zoned SKU identity | zoned path gates on caller `seedSkuId` and persists it (`:2048-2055`, `:2110-2112`) - F-SP-01 | source-verified |
| Rollback | a failed activation returns the original state without charging seed | source-verified |

## Trace

`plant_field` -> `createPlantingWorkOrder`/`createZonedPlantingWorkOrder` -> proposed order -> `maybeActivateCropWorkOrder`/`bindRunnableCropWorkOrder` -> bound or queued with activation hint -> seed expense/bind -> completion -> stand + inventory. The zoned path additionally runs a programme SKU gate whose identity is caller-supplied (F-SP-01).

## Verdict

Functional with a zoned identity gap (source-verified).
