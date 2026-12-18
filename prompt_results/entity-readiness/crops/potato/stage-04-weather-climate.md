# Stage 4 — Weather and climate: good and bad

Verdict: **partially functional** (E/R/X/F/O/S pass; P partial). Evidence:
source-verified + committed-artifact. Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `get_observation` (`weatherOutlook`, forecast bands), `get_field_status` (`blightProtectantWindow`, stress), `manage_work_windows`, `get_extreme_outlook`, `manage_water_ops`; generated schemas, read tools restricted to ids/filters/paging. |
| Registration / availability | observe tools phase `*`; `manage_work_windows` `enable`/`read` (`registry/work-windows.ts`); work orders `M/A/E`. |
| Handler → engine mutation | `weather.ts#dailyWeather`/`#forecastWeatherWithConfidence`/`#weatherForStateRead`; `agronomy.ts#createAgronomySystem` nightly `potatoBlightPressure`; `crop-kill-gates.ts#evaluateCropKillGates`; `yield.ts#etDeficitYieldFactor` via `WATER_STRESS_KY`. |
| Scheduler / Night caller | `runTick` schedules `climate`, `events`, `agronomy`; nightly field weather/soil settlement in `agronomy-field-weather.ts#settleFieldWeatherAndSoil`. |
| Persisted state / invariants | `field.cropQuality.blightPressure`, `stand.leafWetnessHours`, `field.gddAccrued`, `state.climate`; `validateDailyWeather` bounds generated weather. |
| Observation / alert | forecast p10/p50/p90 via `observe-alerts.ts#publishedForecastBand`; `cropSprayWindowAlert`, `observe-alerts.ts` blight alerts; work-window `WORK_WINDOW_CLOSED` with enabling tool. |
| Ledger / NAV | weather damage reaches yield → lot value → `settledLotPriceCents`/NAV; no direct cash post from weather alone. |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| GDD 7.2/29 °C, 1,350 °C-days, no vernalization | `catalog/data/crops/potato.json`; `phenology.ts#gddForDay`, `#VERNALIZATION_REQUIRED_CHILLING_HOURS` | committed-artifact + source-verified | live; potato is not in the vernalization-required set |
| Fahrenheit °F-days are `1.8 × °C-days`, never ±32 | `catalog/data/realism/calibration.json` (`GDD_F = 1.8 * GDD_C`); `core/units.ts` uses F↔C only for temperatures | committed-artifact + source-verified | no GDD ±32 path in current source |
| 7.2 °C soil-temperature gate | `timing-curves.ts#PLANTING_SLOPES.potato.minSoilTempC = 7.2`, `#CALIBRATED_PLANTING_WINDOWS.potato.minSoilTempC = 7.2` | source-verified | live |
| Cool wet seasons / humid leaf wetness drive late blight | `crop-quality.ts#potatoBlightPressure` (10–30 °C, precip/4, stage canopy weights, prior-potato rotation) stored nightly in `agronomy.ts` | source-verified | live and observable |
| Dryland ET deficit reaches yield | `yield.ts#WATER_STRESS_KY.potato` (overall 1.1, tuber_initiation_bulking 1.25), `#etDeficitYieldFactor`, `#waterStressKyDiagnostics` | source-verified | live; note `waterStressStageFor('potato','flowering')` is the only mapping to the 1.25 band; vegetative/grain_fill fall back to 1.1 (observation alias calls those tuber stages) — a calibration nuance, not a dead loop |
| Crusting / replant / waterlogging / frost / hail / heat | `timing-curves.ts#crustingEmergenceLossFraction`, `#crustingStandFactor`, `#replantTriggered`, `#replantEconomics`; `crop-kill-gates.ts#evaluateCropKillGates`; `yield.ts#waterloggingStressFactor`, `#hailDamageFactor` | source-verified | live |
| Predicted flowering date published for spray planning | `phenology.ts#predictedFloweringDayFor`; `observability.ts#get_field_status` publishes `predictedFloweringDay` and `blightProtectantWindow` | source-verified | live (advisory projection, clearly labelled) |
| Late-blight spray window is a real graded gate | `pests.ts#CROP_SPRAY_WINDOWS.potato` (observation), `crop-completion.ts#potatoBlightProtectantWindow` (window −10/+14 d, pressure ≥0.3), `crop-quality.ts#potatoBlightTimingAdjustment` | source-verified | priced at harvest |
| PVY / blackleg windows are real label-compliant gates | `pests.ts#PEST_PROFILES.potato_pvy`/`potato_blackleg` are `provisional: true`; no `CROP_SPRAY_WINDOWS` entry; source comment says "their grade effects need a dedicated persisted pressure channel and are not claimed" | source-verified | **partial** — advisory pressure only; see POT-M4 |

## Findings

- **POT-M4 (Medium)** — PVY and blackleg are provisional advisory profiles with no
  priced spray window or grade consequence; the prompt's "late-blight/PVY/blackleg
  spray windows are real gates" holds only for late blight.

No runtime probe; no weather-derived profitability claim.
