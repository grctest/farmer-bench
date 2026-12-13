# Stage 04 - Weather and climate: good and bad (`oats`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** GDD 4.4/29 C, 1,100 C-days, no vernalization; Celsius and Fahrenheit x1.8; `predictedFloweringDayFor`; small-grain Ky at boot-anthesis; crusting/replant, waterlogging, drought, heat, hail, frost, disease; cool wet harvest mould risk is a real storage driver; Mar 20 planting respects the soil-temperature gate; early frost reaches `frostKillFactor`.

## Claimed behaviour

Oats should accumulate GDD from a low 4.4 C base, be drought-sensitive at boot-anthesis, and have frost/crusting/heat/mould consequences.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Celsius GDD + upper 29 C | Pass | `src/farmbench/engine/phenology.ts#gddForDay`; `oats.json` 4.4/29 |
| Fahrenheit x1.8 | Pass | `src/farmbench/core/units.ts` |
| Flowering projection | Pass | `#predictedFloweringDayFor` from `createCropStand`/advance; published by `observe-views` |
| No vernalization | Pass | `oats.json` false; `createCropStand` sets it only for winter wheat |
| Ky at boot-anthesis | Pass | `src/farmbench/engine/yield.ts#WATER_STRESS_KY.small_grain` overall 1.0, `boot_anthesis` 1.3; `#waterStressStageFor` maps flowering -> `boot_anthesis`; `#etDeficitYieldFactor` consumed by agronomy |
| Crusting / replant | Pass | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered`; `#REPLANT_TRIGGERS.oats` threshold 1,054,000 vs target 1,240,000, deadline day 130 |
| Waterlogging | Pass | `src/farmbench/engine/yield.ts#waterloggingStressFactor` |
| Flowering heat | Pass | `#FLOWERING_HEAT_RULES.small_grain` 32 C, 4%/day; `floweringHeatGroup('oats')` -> small_grain; `crop-kill-gates.ts#evaluateCropKillGates` |
| Hail / frost / disease | Pass | `hailDamageFactor`, `diseaseSeverityYieldFactor`, frost kill gate |
| Soil temperature gate | Pass | `src/farmbench/engine/timing-curves.ts#soilTemperatureGate` (4 C) and `#calibratedPlantingSoilTempGate` |
| Cool wet harvest -> mould | Pass | grain-handling oats note + `storage_sensitive` + `mycotoxinRiskIndex` in storage (stage 11) |

## Trace

`src/farmbench/engine/agronomy.ts#createAgronomySystem` -> `settleFieldWeatherAndSoil` -> `weatherForField`/`dailyWeather` -> `gddForDay` -> `effectiveGddForDay` -> `advanceCropStandTick` -> `dailyQualityProduct` -> persisted stand -> harvest -> lot.

## Findings

None crop-specific in this stage.

## Notes

The 4.4 C base is used biologically (`stand.baseTempC`), not just displayed. No runtime probe.
