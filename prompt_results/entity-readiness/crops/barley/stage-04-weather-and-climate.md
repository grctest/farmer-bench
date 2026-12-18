# Stage 4 — Weather and climate: good and bad

Result: **fully functional** (all gates pass). Evidence class: `source-verified`.

Good seasons are cool-to-moderate with rain at tillering and a dry July
harvest; bad seasons deliver crusting, waterlogging, ET deficit, flowering
heat, hail, and wet humid heading weather driving Fusarium head blight/DON.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_observation`/`get_field_status` publish weather outlook, field weather, stress, leaf wetness, flowering day and spray-window alerts. |
| Reachable | pass | All weather reads are available in every phase; spray/harvest windows gate the corresponding work orders. |
| Executed | pass | Daily weather seeds GDD, soil flux, pest pressure, kill gates and work windows. |
| Effective | pass | Weather changes yield, stand survival, disease pressure, drying and price. |
| Observable | pass | Forecast bands (p10/p50/p90), advisory labels, `cropSprayWindowAlert`, frost/hail notices. |
| Settled / durable | pass | Weather-derived quality is folded into the daily quality product and lot grade. |
| Repeatable | pass | All draws are seed/day/stream addressed; replay is byte-identical. |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Daily weather | `src/farmbench/engine/weather.ts#dailyWeather`, `#weatherForStateRead`, `#weatherForRunDay`, `#validateDailyWeather`, `#relativeHumidityForDay` | Seeded, bounded daily T/precip/RH/wind/et0; regime-aware resolver. | source-verified |
| GDD units | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY = 1.8`, `#fahrenheitDaysToCelsiusDays` | °F-days are scaled ×1.8, never ±32; canonical GDD is Celsius. | source-verified |
| GDD curve | `barley.json` GDD base 4 °C, upper 28 °C, 1,100 °C-days, no vernalization; `phenology.ts#gddForDay`, `#solarGddModifier`, `#stageForStandGdd`, `#VERNALIZATION_REQUIRED_CHILLING_HOURS` | Spring barley matures on ~1,100 C-days with no chill requirement; 4 °C planting gate lets it precede corn. | source-verified |
| Flowering forecast | `phenology.ts#predictedFloweringDayFor`, `observability.ts:713–722` (`advisory: true`) | Publishes a planning date from a fixed mean GDD/day so the agent can target a fungicide window. | source-verified |
| Water stress | `yield.ts#WATER_STRESS_KY` (small-grain entry 1.0 overall / 1.3 boot-anthesis), `#waterStressStageFor`, `#etDeficitYieldFactor`, `#kyForCropStage`; `agronomy.ts#waterStressKyDiagnostics`, `#etWaterQualityCounterfactual` | ET-deficit yield loss is live; advisory `waterStressFactor` is labelled, not a second multiplier. | source-verified |
| Crusting / replant | `timing-curves.ts#crustingEmergenceLossFraction`, `#crustingStandFactor` (advisory alias), `#replantTriggered`, `varieties.ts#remainingSeasonGddForDay`; `observe-alerts.ts` crust/replant alerts | Hard rain on a cold seedbed kills stand; replant economics use the same remaining-GDD path. | source-verified |
| Flowering heat | `timing-curves.ts#FLOWERING_HEAT_RULES.small_grain` (32 °C, 4%/hot day, kill 36 °C), `#floweringHeatYieldFactor`; `crop-kill-gates.ts#evaluateCropKillGates:149–187` (barley routed to `small_grain` via `crop-zones.ts:1772`) | Heat at anthesis grades and can kill the stand. The prompt's "heat raises protein past spec" is **not** implemented — protein is N-only (`barleyProteinPctFromNitrogen`); heat only reduces yield/quality. | source-verified |
| Hail / frost | `weather.ts#hailSwathIntensity`, `#hailDamageForField`, `#frostHarvestGate`, `#frostPocketOffsetForProfile`; `crop-kill-gates.ts#HAIL_KILL_THRESHOLD`, `#HAIL_BACKGROUND_INTENSITY_SHARE` | Swath and background hail plus frost pocket are priced; background hail cannot kill a young stand. | source-verified |
| Humidity / leaf wetness → Fusarium | `pests.ts#PEST_PROFILES.fusarium_head_blight` (leaf-wetness threshold 15 h), `#diseaseInfectionPressure`, `#leafWetnessHours`, `#CROP_SPRAY_WINDOWS.barley` (flowering −7…+7 d, enablingTool `spray_field`), `#cropSprayWindowAlert` | Humidity/leaf wetness reach a real disease-pressure value and a spray-window alert, not just a notice. | source-verified |
| New exports (post-remediation) | `weather.ts#cropCoefficient`, `#CROP_COEFFICIENT_STAGE_BANDS`, `#dailyWeather`, `#weatherYearFor` | Exported and consumed by ET/stage paths. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| GDD is Celsius; °F scaled ×1.8, never ±32 | `core/units.ts`, `phenology.ts#gddForDay` | source-verified | pass |
| 4 °C gate, 1,100 GDD, no vernalization | `barley.json`, `timing-curves.ts#PLANTING_SLOPES.barley` | source-verified / committed-artifact | pass |
| Crusting, waterlogging, ET deficit, flowering heat, hail reachable | `timing-curves.ts`, `yield.ts`, `crop-kill-gates.ts`, `weather.ts` | source-verified | pass |
| Humidity/leaf wetness reach a real Fusarium/spray gate | `pests.ts#CROP_SPRAY_WINDOWS.barley`, `#diseaseInfectionPressure` | source-verified | pass |
| `predictedFloweringDayFor` publishes a plan date | `phenology.ts`, `observability.ts:713` | source-verified | pass |

## Findings

No stage-specific finding. The "flowering heat raises protein past spec"
expectation is a doc/behavior mismatch noted above and tracked as a Low
observation, not a separate finding (protein has one N-only authority).
