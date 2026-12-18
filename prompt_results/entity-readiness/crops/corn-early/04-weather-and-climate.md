# Stage 4 - Weather and climate: good and bad (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| GDD basis 10/30, 1,250 C-days, no vernalization | pass | `corn_early.json` `gdd {base_c:10, upper_c:30, to_maturity_c_days:1250, basis:'season', vernalization_included:false}`; `gddForDay` caps at upper and floors at base (`src/farmbench/engine/phenology.ts:508-531`); `quarterlyCropGdd` divides the day into quarter ticks (`src/farmbench/engine/agronomy.ts:1164-1226`) | source-verified |
| GDD is Celsius; F-days scale ×1.8, never ±32 | pass | `GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `fahrenheitDaysToCelsiusDays`, `celsiusDaysToFahrenheitDays` (`src/farmbench/core/units.ts:168-181`); `assertCanonicalGddUnits` rejects ambiguous `*_f`/`*_f_days` keys at catalog load (`src/farmbench/catalog/crops.ts:49-93`) | source-verified |
| Soil-temperature gate 10 C | pass | `PLANTING_SLOPES.corn_early.minSoilTempC = 10` (`timing-curves.ts:46-51`) and `CALIBRATED_PLANTING_WINDOWS.corn_early.minSoilTempC = 10` (`:323-331`); `germinationFactor` reduces seed quality below the gate (`crop-completion.ts:877-884`); `cold_seedbed` warning (`registry-work-order-planting.ts:1447-1448`) | source-verified |
| Predicted flowering date published | pass | `predictedFloweringDayFor` from planting day and 12 GDD/day (`src/farmbench/engine/phenology.ts:15, 22-64`); field status labels it advisory with `assumedGddPerDay` (`observability.ts:713-722`) | source-verified |
| Crusting after heavy rain | pass | `CRUSTING_EMERGENCE` 25 mm/48 h, 20-35% on loam/clay-loam, 35% at 75 mm (`timing-curves.ts:440-477`); `crustingEmergenceLossFraction` consumed in `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1859-1888`); `crustLossPct` published |
| Replant trigger after crusting | **fail** | `REPLANT_TRIGGERS` has `corn` but no `corn_early` (`timing-curves.ts:484-542`); `hasReplantTriggerForCrop('corn_early')` is false, so `replantRecommended` is always false (`crop-zones.ts:1889-1898`). See CE-06 | source-verified |
| Waterlogging | pass | `waterloggingStressFactor` over the reachable 0.55-0.8 WFPS band (`src/farmbench/engine/yield.ts:137-171`); drown kill gate `DROWN_WFPS`/`DROWN_POND_MM` (`crop-kill-gates.ts`) | source-verified |
| ET deficit with aliased Ky | pass | `WATER_STRESS_KY.corn = {overall 1.3, V6_V12 0.4, VT_R1 1.5, R2_R5 0.8}` (`yield.ts:199-221`); `waterStressCropIdFor('corn_early') = 'corn'` (`:226-250`); stage mapping `vegetative->V6_V12`, `flowering->VT_R1`, `grain_fill->R2_R5` (`:252-295`); `etDeficitYieldFactor` at `agronomy.ts:1946-1954` and persisted as `etDeficitFactor`/`waterStressKyStage` (`:1983-1988`) | source-verified |
| Flowering heat | pass | `FLOWERING_HEAT_RULES.corn` 32 C loss band / 38 C kill (`timing-curves.ts:585-594`); `floweringHeatGroup('corn_early')` resolves to `corn` (`crop-zones.ts:1744-1749`); priced in `evaluateCropKillGates` (`crop-kill-gates.ts:140-192`) | source-verified |
| Green snap at V8-V12 | **fail** | `greenSnapFactor` is exported (`timing-curves.ts:269-275`) but has no caller anywhere under `src/` (grep: definition only). See CE-17 | source-verified |
| Hail | pass | `hailDamageFactor` stage-weighted (`yield.ts:435+`), called by agronomy (`agronomy.ts:1807`); swath intensity from `hailSwathForDay`/`hailDamageForField` with the 0.3 background share. Field-status publishes `hailDamagePct` and `hailReplantRecommended` | source-verified |
| Frost | **inconsistent** | `FROST_CROP_HARDINESS_C.corn_early = 2` (`src/farmbench/engine/weather.ts:55-83`); `corn` has no entry so defaults to 0 (`:86-95`); `FROST_TENDER_CROPS = Object.keys(table)` (`water-rights.ts:1297`) so corn_early needs a frost override at planting while corn does not. See CE-07 | source-verified |
| Disease pressure with 55% resistance | partial | Corn/early share `gray_leaf_spot` and `corn_rootworm` profiles (`src/farmbench/engine/pests.ts:339-396`); the 0.55 rating only scales the pest sensitivity weight `1 - 0.3*0.55 = 0.835` vs corn's 0.82 (`crop-completion.ts:1078-1087`), and only when a variety is named. See CE-10 | source-verified |
| Frost-flexibility claim observable | partial | `frostEscapeProjectionFor` margin uses the stand's own `gddTarget` (1,250 or 1,150), so the earlier-maturity margin is visible in field status (`observability.ts:889-906`); the hardiness inversion above works against it | source-verified |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `plant_field`, `harvest_field`, `get_field_status` | no caller-supplied weather; forecasts are seeded | source-verified |
| Availability predicate | phase `'*'` / `M/A/E` | standard | source-verified |
| Handler | `createPlantingWorkOrder` | frost gate + soil-temp warning; seed quality from germination | source-verified |
| Engine mutation | `runTick` -> agronomy -> `advanceStandDayWithClimate` | GDD, kill gates, `dailyQualityProduct`, telemetry | source-verified |
| Scheduler/Night | `createAgronomySystem`, `settleFieldWeatherAndSoil` | per-field weather, frost floor, tile hazards | source-verified |
| Persisted state | `CropStand.gddAccrued`, `stage`, `cumulativeQuality`, `qualityHistory`, `crustLossPct`, `floweringHotDays`, `frostDamagePct`, `hailDamagePct` | durable across tick/phase |
| Observation | field status + observation alerts | heat, frost, hail, crust, Ky published |
| Ledger/NAV | kill/loss priced through quality and yield; no separate weather ledger | standard |
| Repeat path | second season | no per-entity weather state |

## Findings

- **CE-06 (High)** - no replant trigger for `corn_early`.
- **CE-07 (High)** - `corn_early` is more frost-tender (2 C) than full-season `corn` (0 C default), and is on the tender list `corn` is not. This contradicts the hybrid's frost-escape identity. Fix: align `FROST_CROP_HARDINESS_C` for `corn`/`corn_early` (early hybrid ≤ corn) and derive `FROST_TENDER_CROPS` from the same authority. Positive: at forecast 1 C both crops price the same frost factor. Negative: at -3 C both stands are killed.
- **CE-17 (Medium)** - `greenSnapFactor` has no production caller, so V8-V12 green snap is not simulated. Fix: call it in the agronomy wind path for vegetative corn and fold into thermal/physical quality. Positive: a 100 km/h vegetative wind day reduces quality. Negative: the same wind at flowering is unchanged.
- **CE-10 (Medium)** - 55% disease resistance is nearly cosmetic.

## Verdict

**Partially functional.** GDD, ET/Ky, flowering heat and hail are live and aliased correctly; replant advice, green snap and the frost-hardiness direction are not.
