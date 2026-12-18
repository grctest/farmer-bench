# Stage 4 — Weather and climate: good and bad (oats)

**Stage result: fully functional.**
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `get_field_status` publishes field weather, frost/hail/drought/heat damage, flowering projection and water-stress Ky diagnostics; `get_observation` carries the forecast band. | `observability.ts#getFieldStatus` ~700–950; `observe-alerts.ts#publishedForecastBand`; `weather.ts#weatherForStateRead` | source-verified |
| Reachable | Daily weather is seeded per day; forecasts are bounded p10/p50/p90, not free draws; field-local hail/drift derived from field id. | `weather.ts#dailyWeather` (419), `#forecastWeatherWithConfidence`, `#fieldWeather`, `#fieldLocationFromId` | source-verified |
| Executed | GDD is Celsius; `gddForDay` uses min/max temperatures against base 4.4 and upper 29; Fahrenheit **degree-days** use ×1.8 with no ±32. | `phenology.ts#gddForDay` (508); `core/units.ts#fahrenheitDaysToCelsiusDays`, `#GDD_FAHRENHEIT_PER_CELSIUS_DAY=1.8` | source-verified |
| Effective | `cropCoefficient`/`CROP_COEFFICIENT_STAGE_BANDS` (new exports) drive ET; `etWaterQualityFactor` and `waterStressKyDiagnostics` are live in observation/views/tools; counterfactual helper consumed by `etWaterQualityFactor`. | `weather.ts#cropCoefficient` (1737), `#CROP_COEFFICIENT_STAGE_BANDS` (1728), `#dailyWeather`, `#weatherYearFor` (1707); `agronomy.ts#etWaterQualityFactor` (1946 call), `#waterStressKyDiagnostics` (205), `#etWaterQualityCounterfactual` | source-verified |
| Effective | Small-grain Ky applies with drought sensitivity at boot–anthesis (`overall 1.0`, `boot_anthesis 1.3`); oats maps to `small_grain` and is consumed by `etDeficitYieldFactor` in the live agronomy pass. | `yield.ts#WATER_STRESS_KY` (199–202), `#waterStressCropIdFor` (244), `#waterStressStageFor` (253), `#etDeficitYieldFactor` (312); `agronomy.ts` 246/252 | source-verified |
| Effective | Bad seasons priced: crusting, waterlogging, boot–anthesis drought, flowering heat, hail/frost kills, and a cool-wet mould-risk storage driver. `floweringHeatYieldFactor`, `crustingEmergenceLossFraction`, `replantTriggered`, `frostKillFactor` are live. | `timing-curves.ts#floweringHeatYieldFactor` (678), `#crustingEmergenceLossFraction` (450), `#replantTriggered` (559), `#frostKillFactor`; `crop-kill-gates.ts#evaluateCropKillGates`; `drying.ts#mycotoxinRiskIndex` (32 lb/bu factor) | source-verified |
| Effective | Early Mar 20 window gated by 4 °C soil temperature (early but not frozen); frost events reach `frostKillFactor` via the shared kill verdict. | `timing-curves.ts#PLANTING_SLOPES.oats.minSoilTempC=4`, `#calibratedPlantingSoilTempGate`; `crop-kill-gates.ts#evaluateCropKillGates`; `water-rights.ts#frostPlantingGate` | source-verified |
| Effective | `predictedFloweringDayFor` publishes a date (advisory, fixed-rate) that the agent can plan around; stored on the stand and published by field status. | `phenology.ts#predictedFloweringDayFor` (22, called 88/467/755); `observability.ts` 713–722 | source-verified |
| Settled | Daily weather truth is stream-addressed by seed/day so replay is deterministic; no caller can forge a forecast into settlement. | `core/rng.ts#RNG_STREAMS`; `weather.ts#weatherForStateRead`; `observe.ts#ObservationBasis` advisory labels | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| GDD Celsius base 4.4/upper 29, no vernalization | source-verified | `oats.json`, `phenology.ts#gddForDay` |
| °F degree-days ×1.8, never ±32 | source-verified | `units.ts#fahrenheitDaysToCelsiusDays` |
| small-grain boot–anthesis Ky live | source-verified | `yield.ts#WATER_STRESS_KY`, `agronomy.ts` |
| crusting/frost/heat/hail/drought reachable | source-verified | `timing-curves.ts`, `crop-kill-gates.ts` |
| mould-risk storage driver real (32 lb/bu coefficient) | source-verified | `drying.ts#mycotoxinCoefficientForProfile` |
| flowering date observable | source-verified | `phenology.ts#predictedFloweringDayFor`, `observability.ts` |

## Notes

`waterStressFactor` and `lodgingLossFactor` remain advisory legacy calculators with no
production caller (they cite `ADVISORY_LOSS_FACTOR_LABELS`); the live paths are
`WATER_STRESS_KY`/`etDeficitYieldFactor` and `lodgingStressFactor`. This is documented,
not an oat defect.
