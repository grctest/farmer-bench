# Stage 4 - Weather and climate: good and bad

## Stage question

Does weather actually make or break corn - GDD in Celsius, cold-soil planting, post-plant crusting and replant, waterlogging, stage-specific ET deficit, flowering heat, green snap, hail, frost and disease - and can the agent plan around it?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_field_status`, `get_field_microclimate`, `get_weather`/climate tools are registered; weather is not caller-settable on planting/harvest. |
| Reachable | Pass | source-verified | Seeded weather is generated for every day; the climate regime is catalog-backed and read through `createClimateSystem`. |
| Executed | Pass | source-verified | The agronomy tick applies GDD, hail, frost, heat, waterlogging and ET-deficit factors from generated weather. |
| Effective | Pass | source-verified | Factors multiply persisted stand quality / harvested yield; they are not notices. |
| Observable & recoverable | Pass | source-verified | Field status publishes water-stress Ky stage, ET-deficit factor, hail/frost damage, flowering hot days, predicted flowering (advisory), leaf wetness and infection pressure. |
| Settled & durable | Pass | source-verified | Frost/hail/heat damage persists on the stand; heat-dome kills mark the stand failed. |
| Repeatable & economical | Partial | source-verified | Weather is deterministic per seed/day, but one advertised channel (green snap) is not consumed - see CR-F01. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| GDD 10/30 C to 1,425 C-days, no vernalization | `corn.json:4-9`; `gddForDay` `phenology.ts:439-462` | committed-artifact + source-verified | Confirmed |
| Fahrenheit input converted by x1.8, never +/-32 | `src/farmbench/core/units.ts:168-181` (`GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `fahrenheitDaysToCelsiusDays`); loader rejection `catalog/crops.ts:56-89` | source-verified | Confirmed |
| 10 C soil-temperature gate | `timing-curves.ts:39-44` (`PLANTING_SLOPES.corn`), `:453` (`calibratedPlantingSoilTempGate`) | source-verified | Wired in the seedbed assessment and zoned planting |
| Crusting after heavy rain cuts emergence | `timing-curves.ts:471-478` (`CRUSTING_EMERGENCE`), `:481` (`crustingEmergenceLossFraction`); `crop-zones.ts:1579-1612` (`cropWeatherStress`) | source-verified | Wired into agronomy stand telemetry |
| Replant trigger: corn < 18,000 plants/ac vs 32,000 target before day 145 | `timing-curves.ts:523-528` (`REPLANT_TRIGGERS.corn`), `:597` (`replantTriggered`) | source-verified | Wired (`crop-zones.ts:1603-1612`) |
| Waterlogging stress curve | `yield.ts:136-168` (`waterloggingStressFactor`); applied `agronomy.ts:1732-1746` | source-verified | Wired |
| Stage Ky: V6-V12 0.4, VT-R1 1.5, R2-R5 0.8, overall 1.3 | `yield.ts:195-217` (`WATER_STRESS_KY.corn`), `:249-291` (`waterStressStageFor`), `:308-324` (`etDeficitYieldFactor`) | source-verified | Wired through `etWaterQualityFactor` (`agronomy.ts:166-200`) |
| Flowering heat: >32 C at VT-R1, 5-10%/day | `timing-curves.ts:625-632` (`FLOWERING_HEAT_RULES.corn`), `:699` (`floweringHeatYieldFactor`); applied `agronomy.ts:1795-1809` | source-verified | Wired |
| Green snap at V8-V12 in high wind | `timing-curves.ts:266` (`greenSnapFactor`) | source-verified | **Not wired**: no production caller (only `scripts/calibration-report.ts`) - CR-F01 |
| Hail damage by stage | `yield.ts:431-450` (`hailDamageFactor`); applied `agronomy.ts:1723-1731` | source-verified | Wired |
| Frost kill | `timing-curves.ts:248` (`frostKillFactor`); applied `agronomy.ts:840,1842-1856` | source-verified | Wired |
| Disease pressure (gray leaf spot for corn) | `pests.ts:381-393`; `yield.ts:453-464` (`diseaseSeverityYieldFactor`); settlement `crop-completion-harvest.ts` | source-verified | Wired |
| Predicted flowering date is published and advisory | `phenology.ts:23-49` (`predictedFloweringDayFor`), `:399-402`; `observability.ts:707-715` (`floweringProjection`, `advisory: true`) | source-verified | Wired as an advisory projection at `CALIBRATED_DAILY_GDD` (`phenology.ts:14`) |
| Smoke reaches a spray/harvest gate | `work-windows.ts:14` (`SMOKE_RESTRICT_INDEX=55`), `:94,189,304`; refusal `field-work.ts:170,367,665` | source-verified | Wired via `WORK_WINDOW_CLOSED` |
| Humidity reaches drydown and leaf-wetness disease pressure | `weather.ts:467` (`relativeHumidityForDay`); `crop-zones.ts:1617-1626` (leaf wetness), `:1645-1658` (infection pressure); `harvest-moisture.ts` VPD drydown | source-verified | Wired |
| Heat-dome flowering kill | `agronomy.ts:1902-1913` | source-verified | Wired |
| Crop coefficient/stage bands | `weather.ts:1661-1680` (`CROP_COEFFICIENT_STAGE_BANDS`, `cropCoefficient`) | source-verified | Wired into ET potential |

## Full trace

- Public tool: `get_field_status` (`observability.ts:460`), `get_field_microclimate`, `get_climate`; weather affects `plant_field`/`harvest_field`.
- Schema/registration/availability: read tools phase `*`; work tools as in stage 1; all through `TOOL_REGISTRY` (`registry.ts:586`) and `availableToolsForState` (`registry.ts:747`).
- Handler: weather is generated in `dailyWeather` (`weather.ts:369`) and field-localised by `fieldWeather` (`weather.ts:843`); agronomy consumes it in `createAgronomySystem` (`agronomy.ts`).
- Engine mutation: stand `dailyQuality`/`cumulativeQuality`, `gddAccrued`, `stage`, `floweringHotDays`, `hailDamagePct`, `frostDamagePct`, `waterStressKyStage`, `etDeficitFactor`; soil water and temperature.
- Scheduler/Night: GDD accrues on the tick from the thermal gate (soil temperature and weather) regardless of field trafficability - `quarterlyCropGdd` has no trafficability input (`agronomy.ts:1126-1134`, call at `:1321-1336`); trafficability gates work orders and the soil/water settle (`agronomy.ts:1412`). Heat hot-days increment at Night (`agronomy.ts:1802`). The same gap is reported as F-08 in the corn-early audit.
- Observation: field status stand block (`observability.ts:640-720`).
- Ledger/NAV: none directly; growing crop value reads the stand.
- Invariants: bounded 0..1 quality channels are clamped in `phenology.ts`/`agronomy.ts` to avoid `RangeError`.

## Source-verified specifics

- Corn's GDD basis is Celsius with a 30 C upper cutoff; the engine computes `((min(tMax,30) + max(tMin,10))/2 - 10)` clamped at zero (`phenology.ts:457-461`). There is no 32-degree offset anywhere in that path.
- The flowering-heat group maps `corn`/`corn_early` to the corn VT-R1 rule (`timing-curves.ts:625-632`); hot days reset to zero on a cooler night (`agronomy.ts:1799-1803`).
- Leaf-wetness hours + inoculum + degree days feed `diseaseInfectionPressure`, with a recent fungicide cutting it to 0.3 (`crop-zones.ts:1639-1658`); the gray-leaf-spot profile is corn-specific.

## Gaps

- **CR-F01 (Medium)**: `greenSnapFactor` is exported and banded but has no production caller, so a V8-V12 windstorm cannot green-snap the stand. The calibration report exercises it, which makes it look alive in tooling but not in the game.
- The ET-deficit path is source-verified but its magnitudes are provisional; no fixed-seed run measured realised corn water loss (runtime not re-probed).
