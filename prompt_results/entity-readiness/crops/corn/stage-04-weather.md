# Stage 4 — Weather and climate: good and bad

**Outcome:** partially functional (source-verified). Waterlogging, ET deficit, flowering
heat, hail, frost and disease all reach the corn settlement path; **green snap has no
live caller (F-03)** and the live `advanceStandDayWithClimate` path is unused (F-05).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| GDD base 10 °C, upper 30 °C, 1425 °C-days, no vernalization; °F-days ×1.8 (no offset) | source-verified | `crops/corn.json`; `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays`; `engine/phenology.ts#gddForDay` | pass |
| Soil-temperature gate 10 °C (PLANTING_SLOPES + calibrated) | source-verified | `engine/timing-curves.ts#PLANTING_SLOPES.corn.minSoilTempC`; `#CALIBRATED_PLANTING_WINDOWS.corn.minSoilTempC`; `#calibratedPlantingSoilTempGate` | pass |
| Post-plant crusting loss and stand factor | source-verified | `engine/timing-curves.ts#crustingEmergenceLossFraction`, `#CRUSTING_EMERGENCE`; `engine/crop-zones.ts`; `engine/agronomy.ts` (`crustEmergenceFactor`) | pass |
| Replant trigger + rescue economics | source-verified | `engine/timing-curves.ts#REPLANT_TRIGGERS.corn`, `#replantTriggered`, `#replantEconomics`; `tools/registry-work-order-planting.ts` | pass |
| Dryland ET deficit with stage Ky 0.4 (V6–V12), 1.5 (VT–R1), 0.8 (R2–R5), overall 1.3 | source-verified | `engine/yield.ts#WATER_STRESS_KY.corn`, `#waterStressStageFor`, `#kyForCropStage`, `#etDeficitYieldFactor`; `engine/agronomy.ts` (`waterChannel`) | pass |
| Flowering heat rule threshold 32 °C, 5–10%/hot day, kill at 38 °C | source-verified | `engine/timing-curves.ts#FLOWERING_HEAT_RULES.corn`, `#floweringHeatYieldFactor`; `engine/crop-kill-gates.ts` | pass |
| Green snap at V8–V12 | source-verified | `engine/timing-curves.ts#greenSnapFactor` — declaration only, zero callers | **F-03 (Medium)** |
| Hail swath damage | source-verified | `engine/weather.ts#hailDamageForField`, `#hailSwathIntensity`; `engine/agronomy.ts` (`hailQualityFactor`); `engine/yield.ts#hailDamageFactor` | pass |
| Frost hardiness for corn at +2 °C and graded frost factor | source-verified | `engine/weather.ts#FROST_CROP_HARDINESS_C`; `engine/crop-kill-gates.ts#evaluateCropKillGates`; `engine/timing-curves.ts#frostKillFactor` | pass |
| Disease pressure (humidity / leaf-wetness) reaches corn lot grade and yield | source-verified | `engine/agronomy.ts` (`infectionPressure`, `leafWetnessHours`); `engine/crop-completion-harvest.ts` (corn branch calls `diseaseSeverityYieldFactor`); `engine/observe-views.ts` | pass |
| `predictedFloweringDayFor` published as an advisory planning date | source-verified | `engine/phenology.ts#predictedFloweringDayFor`; `tools/registry/observability.ts` (`floweringProjection`, assumed GDD/day) | pass |
| Smoke / work-window gates | source-verified | `engine/work-windows.ts#workWindowForDay`, `#workWindowGate`; `engine/observe.ts` observation alerts | pass |

## End-to-end trace

- **Tools**: `get_field_status` (`observe`, `*`), `get_forecast`/weather reads,
  `manage_work_windows`, `plant_field`, `harvest_field`, `spray_field`.
- **Handler**: `settleFieldWeatherAndSoil` resolves per-field microclimate and frost
  offset; `createPlantingWorkOrder` computes crusting/replant and soil-temp fitness;
  `applyHarvestCompletion` prices shatter/delay.
- **Engine mutation**: `engine/agronomy.ts` per-tick pass computes `cropGdd` via
  `quarterlyCropGdd`/`effectiveGddForDay`, `waterChannel` from `etDeficitYieldFactor`,
  `thermalQuality` from heat/frost, `pestQuality` from
  `pestPressureComponents`/`diseaseSeverityYieldFactor`, and folds them through
  `dailyQualityProduct` via `advanceCropStandTick`.
- **Kill gates**: `engine/crop-kill-gates.ts#evaluateCropKillGates` handles frost,
  drown, hail, drought, flowering heat.
- **Scheduler/Night**: the agronomy system runs each tick; events system drives
  heat dome/hail/drought strengths.
- **Persisted state**: stand `gddAccrued`, `cumulativeQuality`, `qualityHistory`,
  `infectionPressure`, `leafWetnessHours`, `floweringHotDays`, `hailDamagePct`,
  `frostDamagePct`, `etDeficitFactor`.
- **Observation**: `get_field_status` publishes stage, GDD, flowering projection,
  hail/frost damage, flowering hot days, leaf wetness, infection pressure, frost
  escape margin, and per-field weather outlook.
- **Ledger/NAV**: weather has no direct posting; insurance claims and
  prevented-planting ride on the same calendar (see stage 6).
- **Invariants**: stand stage/quality bounded in observation and invariants.

## Status

The only advertised corn weather damage with no live consequence is green snap (F-03).
`advanceStandDayWithClimate` (F-05) is a dead secondary wrapper; the live path is
`advanceCropStandTick`.
