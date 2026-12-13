# Stage 04 - Weather and climate: good and bad (`soybean`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** GDD 10/30 C, 1,200 C-days, no vernalization; Fahrenheit x1.8 never +/-32; `predictedFloweringDayFor` publishes a date; bad seasons price crusting/replant, waterlogging, ET deficit (Ky 0.85 overall, 0.5 R1-R2, 1.1 R3-R5), flowering heat, hail, frost, disease; late-autumn EMC/drydown; light pollination changes set, not just a notice.

## Claimed behaviour

Soybean development should be driven by Celsius GDD with a 30 C upper cut-off, shaped by stage-weighted ET deficit and heat, and its light pollination dependence should move realized yield. A wet, cool autumn should push moisture through the EMC model into harvest loss.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Celsius GDD + upper cut | Pass | `src/farmbench/engine/phenology.ts#gddForDay` (base/upper, C-days); `src/farmbench/core/units.ts` Fahrenheit conversion x1.8 |
| Flowering projection | Pass | `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` called from `#createCropStand` and `#advanceCropStandTick`; published via `src/farmbench/engine/observe-views.ts` |
| Vernalization irrelevant | Pass | `soybean.json` `vernalization_included: false`; `createCropStand` only sets `vernalizationIncluded` for winter wheat |
| Crusting / replant | Pass | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered`; `#REPLANT_TRIGGERS.soybean` 65,000 vs 135,000 target, deadline day 161 |
| Water stress Ky | Pass | `src/farmbench/engine/yield.ts#WATER_STRESS_KY.soybean` overall 0.85, R1_R2 0.5, R3_R5 1.1; `#waterStressStageFor`, `#etDeficitYieldFactor` consumed by agronomy |
| Waterlogging | Pass | `src/farmbench/engine/yield.ts#waterloggingStressFactor` (WFPS 0.55-0.8 band) |
| Flowering heat | Pass | `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES.soybean` 32 C, 3%/day, min 4 hot days, stage R1_R2; `#floweringHeatYieldFactor` via `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` |
| Hail / frost / disease | Pass | `src/farmbench/engine/yield.ts#hailDamageFactor`, `#diseaseSeverityYieldFactor`; `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS`; `src/farmbench/engine/timing-curves.ts#frostKillFactor` |
| EMC / drydown | Partial | `src/farmbench/engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct` applies `soybeanEmcMoisturePct` (line 301-314); but `#calibratedFieldDrydownRate` returns undefined for every crop except corn/corn_early, and `src/farmbench/engine/calibrated-weather.ts#calibratedDrydownRatePctPerDay` is typed `crop: 'corn'` only |
| Light pollination | Pass | `src/farmbench/engine/bees.ts#CROP_POLLINATION.soybean` = [0.25 hives/ac, 0.25 sensitivity]; `#pollinationFactor` via `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` in the flowering tick and harvest |
| Climate regime | Pass | `src/farmbench/engine/weather.ts#createClimateSystem`, `#quarterlyCropGdd` bounded regime shift |

## Trace

`src/farmbench/engine/agronomy.ts#createAgronomySystem` -> `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` -> `src/farmbench/engine/weather.ts#weatherForField`/`#dailyWeather` -> `gddForDay` -> `advanceCropStandTick` -> `dailyQualityProduct` -> persisted stand quality -> harvest `applyHarvestCompletion` -> `estimateHarvestMoisture` -> EMC -> `moistureCoupledHarvestLossPct` + shatter -> lot.

## Findings

- SBA-12 (Low): soybean has no calibrated drydown rate. `CALIBRATED_DRYDOWN.soybean` publishes only EMC and shatter terms, and the calibrated drydown helper rejects non-corn crops, so soybean field drydown is the catalog midpoint (1.0-1.5 %/day) scaled by VPD. The EMC floor itself is live and calibrated.
- SBA-02 also affects this stage: the fixation credit the weather-driven N stress reads is constant regardless of soil N.

## Notes

Pollination is applied once through `canonicalPollinationFactor` at both the flowering tick and harvest, so a placed hive yields the same realized service at either gate. No runtime probe.
