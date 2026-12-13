# Stage 04 - Weather and climate: good and bad (`winter_wheat`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** GDD 0/25 C, 1,650 C-days, `vernalization = TRUE`; `vernalizationProgress`/`vernalizationSatisfied` gated so an un-vernalized stand cannot flower; `get_field_status` publishes vernalization progress; small-grain Ky 1.0 overall / 1.3 boot-anthesis consumed; crusting, waterlogging, drought, heat, hail, winterkill/frost, disease; Fusarium spray timing at Feekes 10.5.1 changes infection/mycotoxin; Fahrenheit x1.8.

## Claimed behaviour

Winter wheat should accrue GDD only as vernalized effective time, flower only after 600 chill hours, be drought-sensitive at boot-anthesis, and have Fusarium risk depend on whether a fungicide was applied at head emergence.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Celsius GDD + 25 C upper | Pass | `src/farmbench/engine/phenology.ts#gddForDay`; `winter_wheat.json` base 0 upper 25 |
| Vernalization gate | Pass | `#stageForStandGdd` (lines 588-613) returns `vegetative` for flowering/grain_fill/mature until `vernalizationSatisfied`; `#VERNALIZATION_REQUIRED_CHILLING_HOURS` 600; `src/farmbench/engine/agronomy.ts#WINTER_WHEAT_CHILLING_HOURS` |
| Chilling accrual | Pass | `src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting` (line 1088) with `src/farmbench/engine/chill-photoperiod.ts#CHILLING_SOIL_TEMP_C` 7 C and `#WARM_NIGHT_CHILL_SHARE` 0.15 |
| Effective GDD | Pass | `src/farmbench/engine/phenology.ts#effectiveGddForDay` scales by vernalization fraction and photoperiod; consumed by `src/farmbench/engine/agronomy.ts` (line 1169) |
| Long-day photoperiod | Pass | `#photoperiodFactor`; `src/farmbench/engine/chill-photoperiod.ts#WINTER_WHEAT_CRITICAL_DAY_HOURS` 12, `#WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY` 0.5; only winter wheat is long-day |
| Field status publishes vernalization | Pass | `src/farmbench/engine/observe-views.ts` (lines 622, 2761) publish progress against `WINTER_WHEAT_CHILLING_HOURS` |
| Small-grain Ky | Pass | `src/farmbench/engine/yield.ts#WATER_STRESS_KY.small_grain` overall 1.0, `boot_anthesis` 1.3; `#waterStressStageFor` maps flowering -> `boot_anthesis`; `#etDeficitYieldFactor` |
| Crusting / replant | Pass | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered` |
| Waterlogging | Pass | `src/farmbench/engine/yield.ts#waterloggingStressFactor` |
| Flowering heat | Pass | `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES.small_grain` 32 C, 4%/day, stage `anthesis`; `floweringHeatGroup('winter_wheat')` -> small_grain, evaluated in `crop-kill-gates.ts#evaluateCropKillGates` |
| Hail / frost / disease | Pass | `hailDamageFactor`, `diseaseSeverityYieldFactor`, frost kill gate with hardened winter wheat curve `frostKillFactor(..., hardened)` |
| Fusarium timing at harvest | Pass | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` -> `fungicideSprayedAtHead`/`fusariumTimingAdjustment`; `donRiskPct`, disease grade and value factor; also zoned `settleZonedHarvest` |
| Fusarium spray window alert | Fail (WW-06) | `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` has `barley` but no `winter_wheat`, so `#cropSprayWindowAlert` cannot fire for wheat |
| Fahrenheit x1.8 | Pass | `src/farmbench/core/units.ts` conversion |

## Trace

`createAgronomySystem` -> `settleFieldWeatherAndSoil` -> `weatherForField`/`dailyWeather` -> `gddForDay` -> `effectiveGddForDay` (vernalization x photoperiod) -> `advanceCropStandTick` -> `stageForStandGdd` -> `dailyQualityProduct` -> persisted stand -> harvest `applyHarvestCompletion` -> Fusarium timing -> lot grade/DON.

## Findings

- WW-06 (Medium): the Feekes 10.5.1 Fusarium spray window is priced only at harvest. There is no winter-wheat spray-window alert/deadline because `CROP_SPRAY_WINDOWS` omits it (barley, dry bean and potato are present). An agent gets no timely "spray now" observation even though late/early timing changes the value factor.

## Notes

Winter wheat can accumulate the 600 chill hours inside a 365-day run (cold soil from Nov-Mar at 24 h/day when below 7 C), but its harvest is in the next year (see stage 08). No runtime probe.
