# Stage 9 — Interaction with the crop enterprise it serves

**Stage verdict: Partially functional.** A plant work order does create a persisted crop stand with population/depth/field history and compaction, but uncalibrated-planter error and the precision-seed-meter option do not reach the stand.

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| Plant work order → persisted stand | `applyCropWorkOrderCompletion` `engine/crop-completion.ts` → `applyPlantCompletion` `:438-678` → `createCropStand` `:640-678`; scheduler call `engine/scheduler/index.ts:1674` | source-verified | PASS |
| Full 12.2 m swath | Stand is whole-field (`order.acres === field.acres`) `:456`; no per-width swath modelling | source-verified | PARTIAL (width unused, F2) |
| Population, depth, field history | `populationFactor` `:650`, `planterDepthIn` carried in effect `tools/registry-work-order-planting.ts:893-895`; field `plantBackUntilDay` `engine/crop-operations.ts:682-694` | source-verified | PASS |
| Uncalibrated planter changes stands | Calibration error only in notice `engine/machinery-system.ts:690-702`; stand math uses `effectData.populationFactor` `engine/crop-completion.ts:650` | source-verified | FAIL (F1) |
| `no_till_coulter` 250 kg / 45,000¢ requires plant | `MACHINE_FACTORY_OPTIONS` `engine/machinery.ts:678-685`; `resolveFactoryOptions` `:715-725` | source-verified | PASS |
| `precision_seed_meter` 40 kg / 85,000¢ requires plant | `engine/machinery.ts:686-692` | source-verified | PASS (identity) |
| Precision meter changes stand establishment | `plateMeterEstablishmentFactor` reads caller `seedPlateId`/`meterSetting` `engine/crop-completion.ts:549-554`, not installed option | source-verified | FAIL (F6) |
| Option weight feeds compaction | `machinePhysicsForOrder` `engine/crop-operations.ts:96-144`; `compactionUplift` `engine/soil-grading.ts:93-119`; plant completion `engine/crop-completion.ts:683-715` | source-verified | PARTIAL (F9) |
| Caller can override stamped weight | `effectData.implementWeightKg` wins `engine/crop-completion.ts:685-693`; supplied at order creation `tools/registry-work-order-planting.ts:844-848,908` | source-verified | FAIL (F9) |

## Full trace

- **Public tool / action + exact schema:** `plant_field` (schema includes `seedUnits`, `seedPlateId`, `meterSetting`, `targetPopulationPerAcre`, `planterDepthIn`, `implementWeightKg`, `tyrePressureKpa`, `trafficLaneId`), `configure_machine` (schema includes `optionIds`, `options`, `implementWeightKg`).
- **Registration / availability predicate:** `fieldWorkToolEntries` `tools/registry.ts:134`; `machineryToolEntries` `:169`; `availableToolsForState` `:498-517`.
- **Handler:** `createPlantingWorkOrder` `tools/registry-work-order-planting.ts:385-1123`; factory options `parseAcquisitionOptions` `tools/registry/machinery.ts:136-166`.
- **Engine mutation:** `createCropStand` `engine/crop-completion.ts:640-678`; field compaction `:683-715`; seed-lot and planter setup factors `:515-603`.
- **Scheduler / Night caller:** `runScheduler` completion dispatch `engine/scheduler/index.ts:1623,1674`; `applyFieldOperationCompletion` `engine/crop-operations.ts:1000-1317`.
- **Persisted state + invariants:** `cropStand` quality/sensitivities invariants `engine/state/invariants.ts`; compaction bounded [0,1] `engine/crop-completion.ts:710-715`.
- **Observation / alert:** `get_field_status` exposes crop stand, planting date, predicted flowering (`engine/observe.ts#buildObservation`); `get_machinery_status` exposes `calibrationDays`.
- **Ledger / NAV settlement:** seed expense once `tools/registry-work-order-planting.ts:1069-1081`; growing-crop value `engine/crop-valuation.ts#growingCropValueCents` feeds `scoreFarmRun` `engine/scoring.ts`.
- **Exact source symbols:** `engine/crop-completion.ts#applyPlantCompletion:438`, `#applyCropWorkOrderCompletion`; `engine/crop-operations.ts#applyFieldOperationCompletion:1000`, `#machinePhysicsForOrder:96`; `engine/soil-grading.ts#compactionUplift:93`; `engine/machinery.ts#MACHINE_FACTORY_OPTIONS:678`, `#resolveFactoryOptions:715`.
- **Evidence class:** source-verified; no runtime probe; reference profitability is committed-artifact and not attributed to this implement.
