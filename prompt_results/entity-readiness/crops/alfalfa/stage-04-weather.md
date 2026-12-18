# Stage 4 — Weather and climate: good and bad

Verdict: **fully functional** (with an advisory-symbol caveat). Evidence:
source-verified + committed-artifact.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_forecast`, `get_climate`, `get_field_status`, `manage_work_windows`, `manage_harvest` expose weather. |
| Reachable | pass | seeded weather keyed by seed/day/stream; no hidden state. |
| Executed | pass | `createClimateSystem` and per-day weather feed agronomy, moisture and kill gates. |
| Effective | pass | ET-deficit water stress, crusting, drowning, heat, hail, frost and rain/rewet reach quality, yield and grade. |
| Observable | pass | forecast bands p10/p50/p90 and alerts published with advisory labels. |
| Settled/durable | pass | weather is deterministic by seed, persists via climate state. |
| Repeatable | pass | stream-addressed draws replay exactly. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| GDD 5/30 °C base-5 Celsius, °F scaled ×1.8 no ±32 | `alfalfa.json#gdd`; `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY = 1.8`, `#fahrenheitDaysToCelsiusDays`; `crops.ts#assertCanonicalGddUnits` | source-verified + committed-artifact |
| Ky 1.1 and live ET stress | `src/farmbench/engine/yield.ts#WATER_STRESS_KY.alfalfa = 1.1`, `#etDeficitYieldFactor`, `#waterStressStageFor` | source-verified |
| `waterStressFactor` is advisory (no production caller) | `lat.md/crops.md:58`; source has no live caller outside advisory views | source-verified |
| `waterStressKyDiagnostics` live | `agronomy.ts#waterStressKyDiagnostics` consumed in `observe-alerts.ts`, `observe-views.ts`, `tools/registry/observability.ts` | source-verified |
| Crusting / emergence / replant | `timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`; `crop-zones.ts:1871/1893`, `observability.ts:2763-2769` | source-verified |
| Waterlogging / stand kill | `crop-kill-gates.ts#evaluateCropKillGates`, `#DROWN_WFPS`, `#DROWN_POND_MM`; `weather.ts#fieldWeather` | source-verified |
| Flowering heat / hail / frost | `timing-curves.ts#floweringHeatYieldFactor`; `crop-kill-gates.ts#HAIL_KILL_THRESHOLD`; `weather.ts#frostHarvestGate`, `#FROST_CROP_HARDINESS_C.alfalfa = -8` | source-verified |
| Rain + humidity reach hay moisture | `crop-completion.ts#estimateHarvestMoisture` hay branch (616-643) → `harvest-moisture.ts#estimateHayHarvestMoisturePct` (weather + RH) | source-verified |
| Rain on windrow reaches grade | `crop-completion-harvest.ts:778-788` `rainDamagePct` from `dailyWeather` → `harvestQualityOverlay` → `alfalfaForageQuality#rainPenalty`; `forage.ts#baleForage` uses `windrow.rainHits` | source-verified |
| Forecast bands | `weather.ts#forecastWeatherWithConfidence`, `#CENTRAL_80_Z`; `observe-alerts.ts#publishedForecastBand` | source-verified |
| Bloom date publication | `phenology.ts#predictedFloweringDayFor`, `CALIBRATED_DAILY_GDD = 12`; published as advisory in field status | source-verified |
| Crop coefficient / stage bands exported | `weather.ts#cropCoefficient`, `#CROP_COEFFICIENT_STAGE_BANDS` (post-remediation note) | source-verified |

## Complete trace

- **Exposed/schema**: weather reads are phase `'*'`; `get_forecast` horizon
  bounded 0–7 days in `weather.ts#forecastWeather`.
- **Reachable/executed**: `weatherForStateRead` is the single regime-aware
  resolver; storm gust and solar/wind multipliers applied only there;
  `agronomy-field-weather.ts#settleFieldWeatherAndSoil` resolves microclimate,
  frost floor and drainage per field each tick.
- **Effective**: one failed quality channel compounds via
  `phenology.ts#dailyQualityProduct`; ET deficit is the live water yield path;
  hay moisture is re-estimated from real rain and humidity at settlement.
- **Observable/recoverable**: forecast uncertainty, work-window codes
  (`LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`) with enabling tools;
  `manage_work_windows`, `install_tile` as recovery.
- **Settlement/NAV**: weather-backed grade and moisture flow into lot value and
  NAV; no separate weather cash posting.
- **Repeatability**: deterministic stream draws; no probe run.
- **Findings**: none in this stage. Caveat AF-26-05 (pre-cut cure-window
  forecast) is recorded under stage 8/management because it is an observation
  gap, not a weather-physics defect.
