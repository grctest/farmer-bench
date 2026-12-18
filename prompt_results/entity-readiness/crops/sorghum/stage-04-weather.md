# Stage 4 — Weather and climate: good and bad

**Result: fully functional.** Gates E/R/X/F/O/S/P pass (source-verified; no runtime probe).

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Celsius GDD basis; °F ×1.8 scaling, never ±32 | `core/calendar.ts` + `catalog/crops.ts#assertCanonicalGddUnits`; `core-primitives.md` unit convention | source-verified |
| 38 °C upper ceiling is highest and live | `sorghum.json#gdd.upper_c = 38`; `engine/phenology.ts#gddForDay` (`Math.min(tMaxC, upperTempC)`); `agronomy.ts:1179` passes `stand.upperTempC` | source-verified |
| Heat still hurts above 38 °C | `engine/yield.ts#heatStressFactor` (`1 − (T−38)/10`); `agronomy.ts:1628-1635` | source-verified |
| Flowering heat respects the crop ceiling | `engine/timing-curves.ts#FLOWERING_HEAT_RULES.sorghum` (`thresholdC 38`, `killThresholdC 42`, stage `flowering`); `#floweringHeatYieldFactor`; consumed at `engine/crop-kill-gates.ts:166` from `agronomy.ts:1869` | source-verified |
| Flatter drought curve is consumed | `engine/yield.ts#WATER_STRESS_KY.sorghum = 0.65`; `engine/agronomy.ts#etWaterQualityFactor` at `:1946`; contribution to `thermalQuality`/`waterQuality` at `:2011-2032` | source-verified |
| Frost / drown / hail / drought kills | `engine/crop-kill-gates.ts#evaluateCropKillGates` (ordered verdict), `#HAIL_KILL_THRESHOLD`, `#DROWN_WFPS`, `#DROWN_POND_MM`; live at `agronomy.ts:1869` | source-verified |
| Crusting / replant, disease | `engine/timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered` (sorghum **not** in `#REPLANT_TRIGGERS` — see stage 6); `engine/yield.ts#diseaseSeverityYieldFactor` | source-verified |
| Per-field rain/hail variation | `engine/weather.ts#hailSwathIntensity`, `#hailDamageForField`, `#fieldWeather`; `engine/spatial/weather-field.ts#cellWeatherInputs` | source-verified |
| Forecast published with interval | `engine/weather.ts#forecastWeatherWithConfidence`, `#CENTRAL_80_Z`; `observe-alerts.ts#publishedForecastBand` | source-verified |

## Full trace

- **Public tools.** `get_observation` / `get_field_status` / `get_weather` /
  `get_climate` / `get_extreme_outlook` / `manage_work_windows`. Read-only,
  phase `*`, generated schemas from the registry.
- **Registration/availability.** `tools/registry.ts#TOOL_REGISTRY` single entries,
  `providerVisibleTools`, `availableToolsForState`.
- **Handlers.** `weather.ts#dailyWeather`, `#weatherForStateRead`, `#forecastWeather`,
  `#fieldWeather`; `crop-kill-gates.ts#evaluateCropKillGates`.
- **Engine mutation.** `agronomy.ts#createAgronomySystem` computes `cropGdd`
  (`#gddForDay`-based) and `waterQuality`/`thermalQuality` and calls
  `phenology.ts#advanceCropStandTick`, persisting `gddAccrued`, `stage`,
  `cumulativeQuality`, `qualityHistory`, `floweringHotDays`, `deathCause`.
- **Scheduler/Night caller.** `engine/tick.ts#CANONICAL_SYSTEM_ORDER`: `climate`,
  `events`, `agronomy` run each phase; Night closes the daily quality product
  (`phenology.ts#advanceCropStandTick`, `phase === 'night'` branch at :777).
- **Persisted state/invariants.** `CropStand.gddTarget`, `.upperTempC`,
  `.qualityHistory`, `.floweringHotDays`; `assertStateInvariants` validates the state.
- **Observation/alert.** `observe-alerts.ts:1615` water-stress alert with Ky data;
  `observe-alerts.ts:1638` lodging alert; `get_field_status` publishes
  `waterStressKy`, `etDeficitFactor`, `predictedFloweringDay`, `frostEscapeMarginDays`.
- **Ledger/NAV.** Weather itself posts nothing; realized heat/drought loss reaches
  NAV through the graded lot value (`settledLotPriceCents`) and growing-crop mark
  (`scoring.ts#growingCropValueCents`).

## Source-derived arithmetic (not runtime-probed)

- At `base 10`, `upper 38`, a day with `tMin 24 / tMax 34` yields
  `(min(34,38)+max(24,10))/2 − 10 = 14` GDD; the same day for corn (`upper 30`)
  yields `(30+24)/2 − 10 = 12` GDD. Above 34 °C corn's GDD is capped while
  sorghum keeps accumulating — the heat-ceiling advantage is in the formula.
- Flowering heat for sorghum only fires when `tMax > 38` (vs corn's band, which
  starts lower), so moderate hot days that punish corn do not penalize sorghum.
- Extreme heat above 38 °C is bounded but not invincible: `heatStressFactor`
  reaches 0 by 48 °C and the flowering kill gate fires at 42 °C for one night.
