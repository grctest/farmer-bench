# Stage 4 — Weather and climate: good and bad

**Outcome:** fully functional (source-verified). The 38 °C upper GDD ceiling, the
deliberately flatter 0.65 Ky curve, the 38 °C flowering-heat threshold and the 42 °C
kill threshold are all live, so sorghum tolerates heat better than corn but is still
punished above its ceiling.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| GDD is Celsius, base 10 / upper 38 / 1,300 | source-verified | `sorghum.json` `gdd`; `phenology.ts#gddForDay(baseTempC, tMinC, tMaxC, upperTempC)` | pass |
| 38 °C upper ceiling highest in catalog | source-verified | `catalog/data/crops/*.json` (corn upper 30, sorghum 38) | pass |
| °F GDD scales ×1.8, never ±32 | source-verified | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY = 1.8`, `#fahrenheitDaysToCelsiusDays` | pass |
| `predictedFloweringDayFor` publishes a date | source-verified | `phenology.ts#predictedFloweringDayFor`; `get_field_status` | pass |
| Shallow 0.65 Ky is consumed, flatter than corn 1.3/1.5 | source-verified | `yield.ts#WATER_STRESS_KY`, `#waterStressCropIdFor`, `#etDeficitYieldFactor`; `agronomy.ts#etWaterQualityFactor` | pass |
| `floweringHeatYieldFactor` honours 38 °C, 42 °C kill | source-verified | `timing-curves.ts#FLOWERING_HEAT_RULES.sorghum` (`thresholdC: 38`, `killThresholdC: 42`); `crop-kill-gates.ts` | pass |
| `waterStressFactor` (legacy) not applied twice | source-verified | `yield.ts#waterStressFactor` marked advisory; no production yield caller (see `timing-curves.ts` advisory label) | pass |
| Crusting / replant trigger | source-verified | `agronomy.ts` `crustLossFraction` / `replantTriggered`; `yield.ts` | pass |
| Waterlogging | source-verified | `yield.ts#waterloggingStressFactor`; `crop-kill-gates.ts#DROWN_*` | pass |
| Hail, frost, disease | source-verified | `yield.ts#hailDamageFactor`, `#diseaseSeverityYieldFactor`; `weather.ts#FROST_CROP_HARDINESS_C.sorghum = 2` | pass |
| Extreme heat above 38 °C hurts | source-verified | `FLOWERING_HEAT_RULES.sorghum.thresholdC: 38`; `gddForDay` caps tMax at 38, then heat-kill gate at 42 | pass |
| Sorghum vs corn drought hedge visible | source-verified | `get_field_status` `waterStress` + `waterStressKy` | pass |

## End-to-end trace

- **Tools**: `get_field_status`, `get_weather_forecast`, `get_observation`.
- **Handler**: `weather.ts#dailyWeather`, `forecastWeatherWithConfidence`.
- **Engine mutation**: `phenology.ts#advanceCropStandTick` / `gddForDay` accumulate
  thermal time capped at 38 °C; `agronomy.ts` folds the ET-deficit water channel and
  flowering-heat factor into daily quality.
- **Scheduler/Night**: agronomy pass per tick; kill gates in `crop-kill-gates.ts`.
- **Persisted state**: stand `gddAccrued`, `dailyQuality`, `cumulativeQuality`,
  `deathCause`.
- **Observation**: `get_field_status` publishes `waterStress`, `waterStressKy`,
  `etDeficitFactor`, `floweringHotDays`, `frostRisk`.
- **Ledger/NAV**: no posting; yield quality flows to harvest.
- **Invariants**: `assertStateInvariants`.

## Findings

- No sorghum-specific weather defect. Source arithmetic confirms the sorghum Ky curve
  is strictly shallower than corn's at every stage and is the live consumed curve.
