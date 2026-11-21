# Stage 2 — Cut timing

## Intended behavior

An agent should be able to estimate field harvest moisture, understand moisture-coupled harvest loss, and apply the soybean shatter rule when deciding when to cut. `lat.md/crop-operations#Crop operations#Valuation and moisture` says `estimateFieldHarvestMoisturePct` and `moistureCoupledHarvestLossPct` couple moisture to loss and that calibrated corn/soybean targets, VPD drydown bands, soybean EMC tracking, and the 0.5 bu/ac shatter rule live in `CALIBRATED_DRYDOWN` (`lat.md/crop-operations#Crop operations#Valuation and moisture`).

## What works now

- Harvest settlement genuinely computes moisture from maturity to cutting day. `estimateHarvestMoisture` walks daily weather from the maturity ordinal to the harvest ordinal and uses `estimateFieldHarvestMoistureWithHumidityPct` when every generated day carries RH, otherwise the neutral-VPD fallback (`src/farmbench/engine/crop-completion.ts:317-352`; helpers at `src/farmbench/engine/harvest-moisture.ts:24-48,130-168`).
- The result reaches the lot and the loss math. `harvestMoisturePct` is written into `harvestToInventory` and feeds `moistureCoupledHarvestLossPct` (`crop-completion.ts:731-754,962-989`). In the seed-1 probe a 40-acre corn field harvested on day 231 produced lot `L-WO-002`, 1,343 bu, `moisturePct: 35`, grade `high moisture`, value 617,780c — a real state mutation.
- `saturationVaporPressureKpa` and `vaporPressureDeficitKpa` are real, bounded helpers used by the humidity path (`harvest-moisture.ts:97-118`).
- PHI violations, combine settings, rotor loss, and cracked-grain downgrading add real losses on top of moisture (`crop-completion.ts:762-786,847-869,961`).

## What is broken or missing now

1. **Calibrated drydown is dead.** `CALIBRATED_DRYDOWN` and `calibratedDrydownRatePctPerDay` (`src/farmbench/engine/calibrated-weather.ts:345-393`) are only re-exported through `src/farmbench/engine/harvest-moisture.ts:4-8`; a full source grep finds no live caller in the engine or tools. The live drydown comes from catalog midpoint bands (`field_drydown_rate_pct_per_day`: corn 0.5-0.8, soybean 1.0-1.5 in `src/farmbench/catalog/data/grain-handling.json`), not the calibrated VPD thresholds.
2. **Soybean EMC tracking is dead.** `soybeanEmcMoisturePct` (`calibrated-weather.ts:396-411`) has no caller. The 2-4%/6-low-RH-hour rule never reaches a field, lot, or observation.
3. **The 0.5 bu/ac shatter rule is dead.** `soybeanShatterBushelsPerAcre` (`calibrated-weather.ts:414-423`) has no caller. Live "shatter" is a generic over-dry penalty: `dryShatterMoisturePct = 12`, `dryPenalty = max(0, 12 - moisture) * 0.5` percent points, plus wet penalty `0.4 * (moisture - safe)` and delay `0.3 * daysDelayed` (`crop-completion.ts:92-96,738-749`). This applies identically to corn and soybeans and is not crop-specific.
4. **The cutting decision cannot use any of it.** See stage 1: the estimate is only materialized at harvest completion (`crop-completion.ts:322-352`), so an agent cannot choose a cutting day by moisture. `get_crop_guide` tells the agent the harvest window in stages, not a moisture forecast (`observability.ts:1052-1104`).
5. **Harvest work order is not auto-bound.** `harvest_field` returned `status:'proposed'`, `machineId:null`, `operatorId:null` in both harvest probes; the agent had to call `activate_work_order {id, machineId:'combine_class7', operator:'W-owner'}` before the lot was created. The result does carry `enablingTool:'activate_work_order'`, but a moisture manager that expects the one-call behavior of `plant_field` will stall.

## Exact fixes

- In `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`, select the crop-specific calibrated rate: for `corn`, call `calibratedDrydownRatePctPerDay('corn', meanTemperatureC, vpdKpa)` (`calibrated-weather.ts:369`) and use its fast/slow bands instead of the catalog midpoint when `runConfig`/catalog flags permit, keeping a catalog fallback for comparability.
- For `soybean`, fold `soybeanEmcMoisturePct` (`calibrated-weather.ts:396`) over runs of low-RH days (RH < `lowRhPct: 40`) and replace the generic dry penalty with `soybeanShatterBushelsPerAcre(moisturePct)` converted to a yield loss in `harvestLossPct` (`crop-completion.ts:741-749`). Add a golden/comparability review because this changes physics.
- Export a read-only `estimateCutWindow(fieldId)` helper that reuses `estimateHarvestMoisture` with `getWeatherForecast` and surface it in `get_field_status` (stage 1 fix) so cutting can be timed.
- Make `harvest_field` use `maybeActivateCropWorkOrder` with `requireRunnable: true`, as planting does (`src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`), or annotate the result with the actual combine id and `enablingTool` so activation is one obvious call.
