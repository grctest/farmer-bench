# Stage 4 — Weather and climate: good and bad

**Verdict: partially functional** (PU-02 Medium carried from stage 3). All
claims source-verified.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| GDD Celsius 10/32, 1,100 to maturity, no vernalization; °F input ×1.8 | `catalog/data/crops/pumpkin.json:4-10`; `catalog/crops.ts#CANONICAL_GDD_KEYS:49-60` (Fahrenheit scaled ×1.8, never ±32); `phenology.ts#gddForDay` | source-verified |
| Soil-temperature gate 12 °C | `timing-curves.ts#PLANTING_SLOPES.pumpkin.minSoilTempC = 12:127-134`; `soilTemperatureGate:214`; `calibratedPlantingSoilTempGate` | source-verified |
| Seeded daily weather, humidity, GDD, rain intensity, heat, frost, hail, wind | `weather.ts#dailyWeather`/`#relativeHumidityForDay`/`#weatherForStateRead`/`#fieldWeather`/`#hailSwathIntensity`/`#hailDamageForField` | source-verified |
| Crusting / replant mechanics | `timing-curves.ts#CRUSTING_EMERGENCE:440`, `#crustingEmergenceLossFraction`, `#replantTriggered:559`, `#replantEconomics:891`; `crustingStandFactor` advisory alias | source-verified |
| Waterlogging / ET deficit | `soil.ts#WATERLOGGING_*`; `yield.ts#waterloggingStressFactor`, `#etDeficitYieldFactor:312`; `agronomy.ts#etWaterQualityFactor:182` | source-verified |
| Flowering heat | `timing-curves.ts#FLOWERING_HEAT_RULES.pumpkin:1760`, `#floweringHeatYieldFactor:678`; `crop-kill-gates.ts#evaluateCropKillGates` | source-verified |
| Frost before Oct 1–20 window | `weather.ts#frostHarvestGate`, `#FROST_CROP_HARDINESS_C`; `crop-kill-gates.ts`; `pumpkin.json:45-58` | source-verified |
| `predictedFloweringDayFor` publishes a plan date | `phenology.ts#predictedFloweringDayFor:22,467,755`; `frostEscapeProjectionFor:132-166`; `get_field_status` publishes `predictedFloweringDay`, `frostEscapeMarginDays`, `frostRisk` (`observability.ts:892-905`) | source-verified |
| Smoke / humidity / leaf wetness reach real gates | `work-windows.ts#workWindowGate`/`#assessWorkWindow` (`SMOKE_RESTRICTED`); `pests.ts` disease requires canopy wetness + inoculum; `cropSprayWindowAlert`; `bees.ts#forageWeatherFactor` for pollination | source-verified |
| Missing pumpkin Ky | `yield.ts#WATER_STRESS_KY:199-221`; `agronomy.ts#waterStressKyDiagnostics:209-210` (`ky = 0`) | source-verified (PU-02) |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `get_weather`/`get_forecast`/`get_climate`/`get_field_status`/`get_work_windows`/`get_crop_guide` observe reads; `manage_work_windows`, `manage_bees`, `spray_field`, `arm_disaster_campaign` mutations. All through `TOOL_REGISTRY`/`availableToolsForState`. |
| **Reachable** | `weatherForStateRead` is the regime-aware resolver for every read; forecast requires target day 1–365, horizon 0–7 and issuedDay = target − horizon (`weather.ts#forecastWeather`). No hidden state, no free draw. |
| **Executed** | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` resolves the field's frost floor (`-2.2 + frostExposureC` clamped [-5.5,-0.5]), tile drainage, soil water; `canonicalPollinationFactor` prices bloom weather; `runTick` runs climate/events/agronomy in canonical order (`tick.ts:26-43`). |
| **Effective** | Daily quality product folds crusting, waterlogging, hail, heat and ET deficit. `evaluateCropKillGates` can kill a stand; `pumpkinFrostInjuryPct` and `pumpkinFrostGradeCeiling` cap grade after sub-−1 °C nights before the cut (`crop-completion-harvest.ts:790-799,897-903`). Flowering heat and hail reach yield/grade. **Drought at fruit set is not Ky-priced** (PU-02); only the legacy soil-water channel applies. |
| **Observable / recoverable** | `get_field_status` publishes predicted maturity, frost escape margin/risk, `floweringHotDays`, `crustLossPct`, `replantRecommended` and enabling tools (`manage_work_windows`, `install_tile`, `start_work_order`). Smoke-restricted windows return `WORK_WINDOW_CLOSED` with a resume path. |
| **Settled / durable** | Weather is seed-derived and replayable (`RNG_STREAMS`, `publishedWeatherSeed`); effects persist on stand telemetry, quality history and lot grade/value. |
| **Repeatable** | Same seed/day/field reproduces identical weather and derived gates; climate regimes are catalog-backed and consume weather exactly once per tick. |

## Finding

- **PU-02 (Medium)** — add `pumpkin` to `WATER_STRESS_KY` and map the fruit-set
  stage; see `findings-and-fixes.md`.
