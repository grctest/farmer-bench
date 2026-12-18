# Stage 4 - Weather and climate: good and bad

Scenario: seed `corn-audit-01`, ruleset `realism_v1`, standard/full, opening
`buildStartingState`, horizon 365 days. No runtime probe: **not re-probed**.

## Verdict: Partially functional

Most of corn's weather response is live: 10/30 C GDD basis with a 1,425 C-day
target, the 10 C soil-temperature advisory, crusting emergence loss, replant
population triggers, stage-specific Ky ET deficit, flowering heat, hail,
frost-kill and humidity/leaf-wetness disease pressure. One advertised corn
mechanic is dead: green snap (`greenSnapFactor`) has no caller at all
(FB-CORN-03). Corn is also missing from the frost hardiness table
(FB-CORN-04).

## Evidence matrix

| # | Claim | Evidence class | Basis |
|---|---|---|---|
| 1 | Corn GDD basis 10 C base, 30 C upper, 1,425 C-days, no vernalization | committed-artifact | `catalog/data/crops/corn.json` `gdd` |
| 2 | GDD is canonical Celsius-days; a Fahrenheit value is scaled by 1.8, never offset by 32 | source-verified | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `#fahrenheitDaysToCelsiusDays`, `#celsiusDaysToFahrenheitDays`; `catalog/crops.ts#assertCanonicalGddUnits` |
| 3 | Daily GDD uses the upper cap and base floor and the growing-season shift | source-verified | `engine/phenology.ts#gddForDay` |
| 4 | Plant corn only in a trafficable seedbed with thermal gate; cold soil warns and lowers predicted germination, refused only at zero | source-verified | `engine/agronomy.ts` (GDD accrues under crop pass), `tools/registry-work-order-planting.ts` (`COLD_SEEDBED_ZERO_YIELD`) |
| 5 | Soil-temperature gate is 10 C for corn | source-verified | `engine/timing-curves.ts#PLANTING_SLOPES.corn`, `#CALIBRATED_PLANTING_WINDOWS.corn`, `#calibratedPlantingSoilTempGate` |
| 6 | Crusting after >25 mm / 48 h on loam/clay-loam cuts emergence 20-35% | source-verified | `engine/timing-curves.ts#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#crustingStandFactor` (advisory alias) |
| 7 | Crusting loss is applied to the stand at emergence and can trigger a replant recommendation | source-interface-verified | `engine/crop-zones.ts#cropWeatherStress`; `engine/agronomy.ts`; `engine/timing-curves.ts#REPLANT_TRIGGERS`, `#replantTriggered` |
| 8 | Replant economics is computed at booking when a stand is thin | source-verified | `tools/registry-work-order-planting.ts` (`REPLANT_REQUIRED`, `replantEconomics`); `engine/timing-curves.ts#replantEconomics` |
| 9 | Corn Ky is 1.3 overall, 0.4 at V6-V12, 1.5 at VT-R1, 0.8 at R2-R5 | source-verified | `engine/yield.ts#WATER_STRESS_KY`, `#waterStressStageFor`, `#kyForCropStage`, `#etDeficitYieldFactor` |
| 10 | The ET-deficit path is the live water channel; `waterStressFactor` is advisory only | source-verified | `engine/agronomy.ts#etWaterQualityFactor`, `#etWaterQualityCounterfactual`; `engine/yield.ts#waterStressFactor` comment; `timing-curves.ts#ADVISORY_LOSS_FACTOR_LABELS` |
| 11 | Flowering heat rules for corn: 32 C threshold, 5-10%/day, kill at 38 C | source-verified | `engine/timing-curves.ts#FLOWERING_HEAT_RULES.corn`, `#floweringHeatYieldFactor`; `engine/crop-kill-gates.ts#evaluateCropKillGates` |
| 12 | Green snap at V8-V12 is declared but never called | source-verified | `engine/timing-curves.ts#greenSnapFactor`; grep finds no other reference in `src/` or `tests/` |
| 13 | Hail damage is stage-weighted and applied per field swath | source-verified | `engine/yield.ts#hailDamageFactor`; `engine/weather.ts#hailSwathIntensity`, `#hailDamageForField`; `engine/agronomy.ts` |
| 14 | Frost kill is graded through the single hardiness table | source-verified | `engine/timing-curves.ts#frostKillFactor`; `engine/crop-kill-gates.ts#frostKillGate`, `#hardinessThresholdC` |
| 15 | Disease pressure reaches a real quality and settlement gate | source-verified | `engine/crop-zones.ts#cropWeatherStress` (`diseaseInfectionPressure`); `engine/crop-completion-harvest.ts` (`diseaseSeverityYieldFactor`) |
| 16 | Predicted flowering is a fixed-rate advisory recomputed from planting day, not a weather-updated forecast | source-verified | `engine/phenology.ts#predictedFloweringDayFor`, `#CALIBRATED_DAILY_GDD`; `tools/registry/observability.ts` (`floweringProjection.basis`, `advisory: true`) |
| 17 | Smoke reaches the spray/harvest gate through work windows; humidity/leaf wetness reach disease pressure | source-verified | `engine/work-windows.ts#workWindowGate`, `#SMOKE_RESTRICT_INDEX`; `tools/registry/field-work.ts#closedWindowBlock`; `engine/crop-zones.ts#leafWetnessHours` |
| 18 | Runtime weather outcomes | runtime-probed: **none** | not re-probed |

## Complete trace

| Trace element | Record |
|---|---|
| Public tool / action and exact schema | Read: `get_field_status`, `get_observation`, `manage_work_windows`, `get_crop_guide`, `get_extreme_outlook`, `get_climate`. Act: `plant_field`, `harvest_field`, `spray_field`. |
| Registration / availability predicate | Entries assembled in `TOOL_REGISTRY`; spray/harvest additionally refuse a closed work window with `WORK_WINDOW_CLOSED` in `tools/registry/field-work.ts` (`closedWindowBlock`). |
| Handler | `engine/agronomy.ts#createAgronomySystem`; `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `engine/crop-zones.ts#cropWeatherStress`; `engine/crop-kill-gates.ts#evaluateCropKillGates`; `tools/registry-work-order-planting.ts`; `tools/registry-work-order-harvest.ts`. |
| Engine mutation | `cropStand.gddAccrued`, `stage`, `dailyQuality`, `cumulativeQuality`, `qualityHistory`, `floweringHotDays`, `hailDamagePct`, `frostDamagePct`, `infectionPressure`, `leafWetnessHours`, `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended`, `etDeficitFactor`, `waterStressKyStage`; field `gddAccrued`, `rainMmLast24h`. |
| Scheduler / Night caller | Agronomy slot in `engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `advanceCropStandTick` closes quality at Night; `work-windows.ts#advanceWorkWindowNight`. |
| Persisted state / invariants | `CropStand` fields above plus `deathCause`; `assertCropStands`; weather validated by `engine/weather.ts#validateDailyWeather`. |
| Observation / alert | `get_field_status`: `predictedFloweringDay`, `floweringProjection`, `floweringHotDays`, `hailDamagePct`, `frostDamagePct`, `infectionPressure`, `leafWetnessHours`, `waterStressKy`, `kyStageFallback`, `etDeficitFactor`, `predictedMaturityDay`, `frostRisk`; work-window alert codes `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`, `OK`. |
| Ledger / NAV settlement | Weather stress reduces `cumulativeQuality` -> biological yield -> lot quantity/value; hail/heat/frost kills can zero a stand; NAV through `growingCropValueCents` and inventory. |
| Exact source symbol | `engine/phenology.ts#gddForDay`; `engine/timing-curves.ts#WATER_STRESS_KY` (in yield.ts), `#FLOWERING_HEAT_RULES`, `#greenSnapFactor`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#floweringHeatYieldFactor`; `engine/yield.ts#waterStressFactor`, `#hailDamageFactor`, `#diseaseSeverityYieldFactor`; `engine/weather.ts#FROST_CROP_HARDINESS_C`. |
| Evidence class | source-verified + committed-artifact; runtime **not re-probed**. |

## Findings

- **FB-CORN-03 (High)** - `greenSnapFactor` is exported and even registered in
  the provisional/source registers (`catalog/provisional.ts`,
  `catalog/source-register.ts`, `validity/calibration.ts`) but has zero callers.
  Vegetative corn in high wind takes no green-snap loss; the only wind loss is
  `lodgingPercentFromWeather`, which returns 0 before `grain_fill`.
- **FB-CORN-04 (High)** - corn is missing from `FROST_CROP_HARDINESS_C` while
  `corn_early` is +2 C; see stage 2.
- **FB-CORN-08 (Medium)** - corn has no `VE/V6/VT/R1/R6` markers. The engine
  publishes the generic ladder (`planted/emergence/vegetative/flowering/grain_fill/mature`)
  and the guide adds no corn aliases, so an agent cannot see that it is in the
  V6-V12 Ky band (0.4) versus an earlier vegetative day.
- **FB-CORN-10 (Medium)** - on the whole-field calibrated path there is no
  early-planting penalty (the calibrated curve only prices late tiers), even
  though `PLANTING_SLOPES.corn.lossPerDayEarly = 0.004` is published; the zoned
  path still uses the legacy slope, so the two paths disagree.
