# Findings and fixes — planting-window farmer

Seed/ruleset/horizon: not re-probed / single / 365d. Prior IDs are historical leads; statuses re-derived from source.

## V28-01 (High, historical) — FIXED whole-field, residual zoned
Source-verified: `createPlantingWorkOrder` rejects finalPlantingOverride VALIDATION_ERROR and does not store it (registry-work-order-planting.ts:1111-1122; effectData:1166-1202 has no such field). Residual in V28-08. Fix remaining: apply same rejection at top of `createZonedPlantingWorkOrder:1570` before fan-out. Positive regression: zoned field + finalPlantingOverride:true → VALIDATION_ERROR, no order. Negative: zoned without override → OK/QUEUED unchanged.

## V28-02 (Medium, historical) — FIXED in handler, Low doc drift remains
Source-verified: getReplantAdvice uses stand.plantingDay (observability.ts:2632) and stand.crustRain48hMm (2650); caller plantingDay/rainMmLast48h echoed ignoredArgs (2633-36). Fix: change description at :2620 to "caller plantingDay/rainMmLast48h are ignored; persisted stand values are used". Positive: caller plantingDay=1 vs stand=140 → result uses 140, ignoredArgs contains plantingDay. Negative: no stand → plantingDay null, no crash.

## V28-07 (High) Queued planting never consumes seed inventory or posts seed expense
Evidence: only call site consumeSeedInventoryForPlantOrder at creation-if-bound (registry-work-order-planting.ts:1444-1455; isBoundWorkOrder:103); activateOperationWorkOrder (registry-work-order-activation.ts:133) and applyPlantCompletion (crop-completion.ts:740) contain no seed consumption (grep-verified single call site engine/input-market.ts:1408 definition). QUEUED reachable via bindRunnableCropWorkOrder queue (registry-work-order-zones.ts:269) / capacity queue (registry-work-orders.ts:2507).
Fix: in `activateOperationWorkOrder` plant branch (and scheduler promotion in engine/scheduler/index.ts runScheduler dispatch), when order transitions proposed/queued→active/reserved and effectData.kind==='plant_crop', call require+consumeSeedInventoryForPlantOrder with persisted seedRequest (cropId/seedUnits/seedLotId/varietyId/seedUnit from effectData) then post seed expense once via inputMarketSeedConsumption workOrderIds guard (input-market.ts:1418). On INSUFFICIENT_INVENTORY return code with enablingTool order_input and do not activate.
Positive regression: fleet busy → QUEUED plant with inventory seed → free machine → activate_work_order → inventory decreases by seedUnits once, seed expense posted once, completion creates stand. Negative: activate twice / scheduler+tool race → second consume returns ALREADY_CONSUMED, inventory unchanged beyond first; insufficient seed at activation → not active, no expense.

## V28-08 (Medium) Zoned planting parity bypass
Evidence: createZonedPlantingWorkOrder:1570 returns at :602 before whole-field gates; no seed-inventory require/consume (grep), caller populationFactor 0.2–1.5 used at :1612-29/:1764 vs computed min(1,seedUnits/target):859 whole-field; finalPlantingOverride not rejected; provisional cash expense only (:1794-1814).
Fix: extract shared pre-checks into zoned entry: reject finalPlantingOverride; derive populationFactor from seedUnits/bookedAcres target (ignore caller value → ignoredArgs); require+consume seed inventory when bound (reuse V28-07 activation hook). Positive: zoned plant with seedUnits=target/2 → populationFactor 0.5 in effectData, inventory consumed pro-rata. Negative: populationFactor:1.5 with tiny seedUnits → VALIDATION_ERROR or ignoredArgs+computed factor, never 1.5.

## V28-03 (Low) get_replant_advice enablingTool 'plant' unresolved
Evidence: observability.ts:2684 enablingTool:'plant'; no tool named plant (plant_field field-work.ts:269); enabling-tool-aliases.ts:1-5 has no plant alias. Fix: change to 'plant_field' in getReplantAdvice. Positive: enablingToolCoverageReport resolves. Negative: unknown field still UNKNOWN_ID (no enablingTool emitted).

## V28-04 (Low) Replant feasibility GDD rate inconsistency 12 vs 15
Evidence: observability.ts:2661 uses (365−day)*12; registry-work-order-planting.ts:627 uses *15 for replantEconomics. Fix: single exported constant (e.g. in timing-curves.ts) used by both. Positive: day where 12-rate infeasible but 15-rate feasible now agrees between advice and REPLANT_REQUIRED economics. Negative: day 365/feasible-false both paths.

## V28-05 (Medium) Calibrated soil-temp gate warning-only whole-field
Evidence: calibratedPlantingSoilTempGate caller only crop-zones.ts:358 (warning); whole-field blocks only germination≤0 (registry-work-order-planting.ts:1228-1242), cold_seedbed warning otherwise (:1220-22). Lat crops:43 says refused.
Fix: in createPlantingWorkOrder after :1218, if calibratedCrop!==null && !calibratedPlantingSoilTempGate(calibratedCrop,soilTempC) return COLD_SEEDBED… with minSoilTempC/enablingTool 'get_field_status' (or explicitly document warn-only and amend lat). Positive: corn at soilTemp below calibrated min → rejected, no order/inventory change. Negative: at/above min → OK.

## V28-06 (Medium) intendedPlantingDay dead; queued drift silently priced at completion day
Evidence: written registry-work-order-planting.ts:1363,1774; grep no engine reader; applyPlantCompletion prices completedClock.day (crop-completion.ts:796). Fix: either consume effectData.intendedPlantingDay in applyPlantCompletion for fitness/coverage (with comment) or remove field and add activation revalidation: in activateOperationWorkOrder plant branch, if clock.day−intended>0 re-run frost/cold checks and return FROST_RISK/COLD with enablingTool. Positive: queued 10d then activated into frost → FROST_RISK, no stand. Negative: same-day activation → unchanged OK.
