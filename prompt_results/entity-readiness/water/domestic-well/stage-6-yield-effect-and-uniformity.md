# Stage 6 - Yield effect and uniformity (domestic well)

**Verdict: Partially functional** [source-verified]. The live water-to-yield path is the ET-deficit/Ky path fed by settled soil water, and a clogged pivot does cost yield through the same path. `yield.ts#waterStressFactor` is confirmed advisory (no production caller). Three of the tools this stage depends on are registered but unreachable through their provider schemas (DW-03), and the unmetered pivot defaults to perfect uniformity with no way to record a meter reading through the public surface (DW-08).

Persona record: seed `3`, ruleset `standard`, opening `home_place_40`, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | partial | `inspect_pivot` (order 15.16, `*`), `set_variable_irrigation` (146), `schedule_irrigation` (146.5), `manage_water_ops` pivot action are all registered. The first three expose almost none of their handler arguments (DW-03). |
| Reachable | partial | `manage_water_ops action=pivot` is fully callable; the others are not, from the closed provider schema. |
| Executed | partial | Settlement `applyIrrigateCompletion` always computes the uniformity/stage/setback factors; the inspection and VRI tools are provider-blocked. `apply_imagery_prescription` can still call `setVariableIrrigation` internally after a paid imagery order. |
| Effective | pass | A lower `field.pivotUniformityPct` lowers delivered mm, which lowers soil water, which lowers the ET-deficit factor and hence stand quality/yield. A clogged pivot is therefore consequential, not a label. |
| Observable | pass | `waterService` publishes `pivotUniformityPct`, `pivotUniformityFactor`, `pivotClogged`; a clogged pass emits `PIVOT_UNIFORMITY` with the under-watered share; `waterBudget.irrigation` publishes settled volume/energy/cost. |
| Settled | pass | No direct cash for uniformity; the consequence is harvested yield/quality. `manage_water_ops action=pivot` costs 6,000 cents via `servicePivot`. |
| Repeatable | pass | Uniformity persists on the field and is re-read each pass; servicing improves it by 8 points (or seeds 95 when unmetered). |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `inspect_pivot` (`field_work.inspect`, 15.16, `*`); `set_variable_irrigation` (`field_work`, 146); `schedule_irrigation` (`field_work`, 146.5); `manage_water_ops` (`water.manage_water`, 105.1, `M/A/E`) pivot action; `calibrate_equipment` kind `irrigation`; `apply_imagery_prescription` (`imagery`). |
| Registration/availability predicate | All admitted; `manage_water_ops` needs `M/A/E`; no state predicates. |
| Handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (inspect branch); `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (VRI, schedule); `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` (pivot); `src/farmbench/engine/imagery.ts#applyImageryPrescription` (VRI writer). |
| Engine mutation | `src/farmbench/engine/water-operations.ts#servicePivot` writes `field.pivotUniformityPct`; `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` writes `field.variableIrrigation` and clears `vriSettlement`; `src/farmbench/engine/machinery-system.ts` lowers uniformity by 10 points (floor 60) when irrigation calibration is overdue on a completed `irrigate_run`; `src/farmbench/engine/sensor-irrigation.ts#advanceSensorDriftNight` writes sensor `drift` and `lastDriftYearIndex/Day`. |
| Scheduler/Night caller | Machinery tick: `advanceSensorDriftNight`; machinery completion pass: calibration-driven uniformity reduction; crop completion: `applyIrrigateCompletion`. |
| Persisted state/invariants | `field.pivotUniformityPct` (0..100 when present), `field.variableIrrigation` (≤6 unique known zones, factor 0.5..1.5), `field.vriSettlement`, sensor `drift` 0..1 and `accuracy` 0..1, `cropStand.waterQuality`, `soil.waterMm`. |
| Observation | `waterService` block; `PIVOT_UNIFORMITY`; `IRRIGATION_UNCALIBRATED`; `SENSOR_DRIFT_DUE`; `waterBudget.irrigation`; `sensorRecalibrationAction`. |
| Ledger/NAV | `servicePivot`: repairs debit / cash credit 6,000. `calibrate_equipment` and `recalibrate_sensor`: their own priced postings. No direct water-right posting. |
| Exact source symbols | `src/farmbench/engine/water-rights.ts#pivotUniformityFactor`, `#walkPivotInspection`, `#irrigationStageWeight`; `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `#variableIrrigationFactor`, `#variableIrrigationZoneFactors`, `#settleVariableIrrigation`, `#MAX_VRI_ZONES`; `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `#moistureNoiseMultiplier`, `#accrueSensorDrift`, `#advanceSensorDriftNight`, `#recalibrateSensor`, `#sensorRecalibrationAction`; `src/farmbench/engine/yield.ts#waterStressFactor` (advisory), `#WATER_STRESS_KY`, `#kyForCropStage`, `#etDeficitYieldFactor`; `src/farmbench/engine/agronomy.ts#etWaterQualityFactor`, `#etWaterQualityCounterfactual`, `#waterStressKyDiagnostics`; `src/farmbench/engine/soil.ts#waterStress`; `src/farmbench/engine/machinery-system.ts` irrigate_run calibration branch. |
| Evidence class | source-verified. |

## Advisory vs live (source-verified)

- `yield.ts#waterStressFactor` has no production caller: the only references are its own re-export (`yield.ts#waterStress` alias), public barrels, `validity/authority-map.ts` (which records it as a legacy advisory calculator) and `timing-curves.ts` metadata. Confirmed advisory.
- `timing-curves.ts#lodgingLossFactor` is likewise advisory; live lodged-stand loss is `yield.ts#lodgingStressFactor`.
- Live water stress: `agronomy.ts#etWaterQualityFactor` takes `min(legacyWaterQuality, etWaterQualityCounterfactual(...))`, where `legacyWaterQuality = 1 - waterStress(soil)` and the counterfactual is `etDeficitYieldFactor` over `WATER_STRESS_KY`. The result becomes `cropStand.waterQuality` through `advanceFieldCrop`, so both `soil.ts#waterStress` (as a floor) and the ET-deficit path reach yield. The prompt's framing is therefore correct in effect, with the ET path as the primary authority.
- The `irrigated` flag for the counterfactual is true if the field has **any** irrigation event in the current crop year, so one pass discounts potential ET by 15% for the rest of the season (`etPotentialMm x 0.85`). That is a modeling choice, not caller-controlled.

## Uniformity math (source-verified)

`pivotUniformityFactor(pct)`: absent -> `{factor: 1, clogged: false}`; `pct >= 85` -> 1; otherwise `max(0.5, 0.55 + pct/200)` rounded to 3 decimals, `clogged: pct < 70`. At 70% the factor is 0.9; at 50% it is 0.8; at 0% it is 0.55 (floor 0.5 is never reached because 0.55 + 0/200 = 0.55).

`walkPivotInspection(pct)` reports `clogged`, `underWateredShare = round(((85 - pct)/100) x 100)/100` when clogged, and a clean/service recommendation.

## Findings

- **DW-03 (High)** - provider schemas for `schedule_irrigation`, `set_variable_irrigation`, `inspect_pivot` (and `schedule_fertigation`). See [findings-and-fixes.md](findings-and-fixes.md#dw-03).
- **DW-08 (Medium)** - unmetered pivot reads as perfect; manual meter write unreachable. See [findings-and-fixes.md](findings-and-fixes.md#dw-08).
- **DW-07 (Medium)** - stage/VRI inflation of infiltrated depth. See [findings-and-fixes.md](findings-and-fixes.md#dw-07).
