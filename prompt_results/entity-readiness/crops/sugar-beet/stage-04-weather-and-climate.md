# Stage 4 — Weather and climate: good and bad (`sugar_beet`)

**Result: fully functional.** Gates E R X F O S P pass. Evidence: source-verified (no runtime probe).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| GDD basis 4.4/30 °C, 1,550 °C-days, no vernalization | `sugar_beet.json#gdd`; `engine/phenology.ts#gddForDay` (#508), `#stageForStandGdd` (#650), `#VERNALIZATION_REQUIRED_CHILLING_HOURS` (#201); `agronomy.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` (#279) | committed-artifact + source-verified |
| GDD canonical Celsius; °F-days scale ×1.8, never ±32 | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY` (#172), `#fahrenheitDaysToCelsiusDays` (#175); `catalog/crops.ts#60-89` | source-verified |
| Per-stage ET water stress priced live | `engine/yield.ts#WATER_STRESS_KY`, `#waterStressStageFor`, `#kyForCropStage`, `#etDeficitYieldFactor`; `agronomy.ts#waterStressKyDiagnostics` (resolved remediation) | source-verified |
| Advisor `waterStressFactor` is advisory-only, not a second multiplier | `lat.md/crops.md#Yield and harvest`; `timing-curves.ts#ADVISORY_LOSS_FACTOR_LABELS` | committed-artifact + source-verified |
| Crusting, waterlogging, drought, heat, hail, frost kill gates | `timing-curves.ts#CRUSTING_EMERGENCE`/`#crustingEmergenceLossFraction` (#440-477), `#crustingStandFactor` (#236), `#replantTriggered` (#559); `crop-kill-gates.ts#evaluateCropKillGates`, `#DROWN_WFPS`, `#HAIL_KILL_THRESHOLD`, `#FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT`; `weather.ts#frostHarvestGate` | source-verified |
| Planting-day projection published | `phenology.ts#predictedFloweringDayFor` (#22), `#CALIBRATED_DAILY_GDD`, `#projectedAnthesisDayPercentiles`, `#frostEscapeProjectionFor`; field status marks it advisory | source-verified |
| Frost protection and defoliator scheduling are gates, not notices | `crop-quality.ts#applyRootFrostExposure` (#483) called by `agronomy.ts#2203`; `scheduler/machine-capability.ts#961-979` requires the bound scoped lifter | source-verified |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `get_field_status` (`observability.ts#498`) publishes forecast/GDD/stress; `plant_field`, `irrigate_field`, `spray_field`, `harvest_field` (`field-work.ts#291/470/370/646`); `manage_harvest`, `manage_storage`; closed schemas from `registry.ts#844-905`. |
| Registration / availability | Single registry entries; `isAgentAdmitted` (#962), phase index (#1037), `availableToolsForState` (#1054); frost-sensitive harvest requires an explicit override via `weather.ts#frostHarvestGate`. |
| Handler → mutation | Work orders carry state-derived weather/effect data; `crop-completion.ts#applyPlantCompletion` folds crusting/stand survival into planting fitness; `agronomy.ts` folds daily stress into `dailyQualityProduct`. |
| Scheduler / Night caller | `engine/agronomy.ts#createAgronomySystem` computes `gddForDay`/`effectiveGddForDay`, `etDeficitYieldFactor`, pest pressure and `applyRootFrostExposure` nightly; `engine/tick.ts#runTick` runs the tick and asserts invariants. |
| Persisted state / invariant | `CropStand.gddAccrued`, `gddTarget`, `stage`, `cumulativeQuality`, `qualityHistory`; `FieldState.soil.waterMm/temperatureC`; invariants check finite/non-negative values. |
| Observation / alert | `get_field_status` reports GDD accrued/target, stage, predicted flowering (advisory), ET deficit/Ky readout, water/nitrogen stress, crust/replant and frost alerts (`observe-alerts.ts`, `observe-views.ts`). |
| Ledger / NAV | Weather losses reach cash through the graded lot's quantity/value factors at harvest and through replant/input work orders; no separate weather ledger entry. |
| Evidence class | source-verified. |

## Good vs bad season

- Good: long, cool-to-moderate season with steady moisture — GDD accrues toward 1,550 while
  ET deficit stays near 1; the advisory flowering/bulking projection lets the agent plan the
  lift before the Nov 15 window end.
- Bad: post-plant crusting on loam/clay-loam (`CRUSTING_EMERGENCE` 25 mm/48 h → 20–35%
  emergence loss) can cross the 23,000 plants/ac sugar-beet replant trigger; waterlogging
  stops trafficability/GDD accrual; dryland ET deficit uses `WATER_STRESS_KY`; heat/hail/frost
  resolve through the shared kill verdict; an early hard frost before completion changes the
  lift decision via `frostHarvestGate` and later prices stored roots via
  `applyRootFrostExposure` / `rootFrostExposureLossPct`.
- No vernalization gate applies to sugar beet; photoperiod response is classified per stand
  but winter wheat is the only long-day crop.
