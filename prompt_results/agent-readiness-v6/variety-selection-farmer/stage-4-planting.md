# Stage 4: Planting — variety-selection-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`plant_field` (`*`, mutation blocked during non-interactive Night): required `field_id`/`fieldId`, `crop`/`cropId`/`crop_id`, `seed_units`/`seedUnits`, optional `variety`/`varietyId`/`variety_id` and `seedLotId`/`seed_lot_id`; machine/operator binding or queueing, seed debit, stand creation and variety-effect persistence.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `plant_field` in `fieldWorkToolEntries` (`*`, order 11) → perennial-block guard → `createPlantingWorkOrder` | source-verified |
| Provider schema / fallback / aliases | Required alternatives `field_id`/`fieldId`, `crop`/`cropId`/`crop_id`, `seed_units`/`seedUnits` in `REQUIRED_TOOL_ARGS`; `variety`, `seedLotId` present; `varietyId`, `variety_id`, `seed_lot_id` absent from closed schema (L-56-4) | source-verified |
| Dispatcher validation | Closed required-alternative `allOf/anyOf`; night mutation refusal in `invokeToolCore` | source-verified |
| Handler | `createPlantingWorkOrder` validates field/crop/failed-stand/variety/trafficability/seed units, computes `populationFactor`, resolves seed lots, builds `varietyEffect` and `plantEffect` | source-verified |
| Engine mutation | `createOperationWorkOrder` + `maybeActivateCropWorkOrder` bind or queue; seed is debited only when `isBoundWorkOrder` (status active/reserved); `applyCropWorkOrderCompletion` → `createCropStand` persists the effect | source-verified |
| Scheduler / Night caller | `runScheduler` promotes a queued order when capacity binds; Night passes complete the stand | source-verified |
| Persisted state / invariants | `field.cropStand`, `workOrders`, ledger and inventory persist; `assertStateInvariants` verifies quantities and cash | source-verified |
| Observation / alert | `buildObservation` publishes `FIELD_CROP_WORK_PENDING`, trafficability, frost and enabling tools | source-verified |
| Ledger / NAV / scoring | Seed debit posts once (inventory or provisional cash path); `growingCropValueCents` values the completed stand in `computeNav`; proposed orders are not valued | source-verified |

## Positive path

A bound planting with a named engine or catalog variety creates a stand with `varietyId`, `varietyYieldFactor`, `varietyGddTarget` and drought/disease-weighted sensitivities, and debits seed once.

## Negative / guard path

`FIELD_OCCUPIED`, `REPLANT_REQUIRED`, `UNKNOWN_VARIETY`, `FIELD_NOT_TRAFFICABLE`, `LICENSE_REQUIRED` (with `relicense_seed` hint), `UNKNOWN_PRODUCT` for unapproved seed SKU, `COLD_SEEDBED_ZERO_YIELD`, `FROST_RISK`, `INSUFFICIENT_FUNDS` and `FIELD_CROP_WORK_PENDING` are specific and leave state unmodified on rejection.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries#plant_field
- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder#isBoundWorkOrder#createZonedPlantingWorkOrder
- src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder#maybeActivateCropWorkOrder
- src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder
- src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion
- src/farmbench/engine/phenology.ts#createCropStand
- src/farmbench/engine/scheduler/index.ts#runScheduler

## Evidence labels

**source-verified** for all traced rows; **historical** for prior leads. No **runtime-probed** claim.

## Stage-specific findings

- **L-56-4 (Low)** — `varietyId`/`variety_id`/`seed_lot_id` are accepted by the handler but not exposed by the schema.
