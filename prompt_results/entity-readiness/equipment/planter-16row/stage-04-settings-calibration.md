# Stage 4: Settings and calibration (best and worst)

Verdict: **Partial**. The 365-day / 1 h planter calibration is real and its
population-error consequence reaches the persisted stand, but a newly bought
planter is calibration-overdue from day 0 unless the purchase included the
`calibration_kit` (finding NEW-CAL-DEBT).

Trace: `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts:112`)
→ `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS`
(`src/farmbench/engine/calibration.ts:57-99`) → `calibrationDays.planter` stamp →
`applyCalibrationConsequences` (`src/farmbench/engine/machinery-system.ts:1234`)
→ `PLANTER_UNCALIBRATED` notice → `applyPlantCompletion`/`applyCropWorkOrderCompletion`
(`src/farmbench/engine/crop-completion.ts:905-950`) → stand `populationFactor` and
seed quality (`crop-completion.ts:928-950, 1116`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Calibration due every 365 days | `CALIBRATION_INTERVAL_DAYS.planter` `calibration.ts:86-99` | 365 | source-verified |
| Takes 1 h | `CALIBRATION_WORKER_HOURS.planter` `calibration.ts:72-84` | 1 | source-verified |
| `CALIBRATION_KINDS` contains planter | `calibration.ts:57-70` | Yes | source-verified |
| Overdue state is real | `calibrationOverdue` `calibration.ts:307-334`; missing stamp counts as overdue | Missing record returns `true` | source-verified |
| Population error consumed by stand settlement | `planterSeedErrorPct` `calibration.ts:335-337`; `UNCALIBRATED_SEED_ERROR_PCT` `calibration.ts:280` = 0.12; consumer `crop-completion.ts:905-950` | 12% population thin + emergence penalty `0.12² = 1.44%` seed-quality loss | source-verified |
| `PLANTER_UNCALIBRATED` alert names the fix | `machinery-system.ts:1336-1349` | Notice cites `calibrate_equipment {kind:'planter'}` | source-verified |
| 1 h cost posts once per interval | calibrate handler accrues `CALIBRATION_WORKER_HOURS[kind]` through the labour path (`machinery-logistics.ts:207-260`); interval stamped at calibration | One accrual per call; no duplicate cash line | source-verified |
| Freshly calibrated planter seeds correctly | `calibrationOverdue` false → `planterSeedErrorPct(false)` = 0 | No population penalty | source-verified |
| New planter starts calibrated | `kitCalibrationDays`/`deliveredCalibrationDays` `src/farmbench/tools/registry/machinery.ts:327-351` | Without `calibration_kit` purchase there is no stamp → overdue from day 0 | source-verified |

## Findings

- **NEW-CAL-DEBT** (Medium): a planter bought without `calibration_kit` has no
  `calibrationDays.planter`, so its first planting takes the 12% error. The
  purchase tool can include the kit, but the default purchase is penalised.
  Fix: stamp a delivery calibration for planter-capable machines at purchase, or
  make the first `plant` order issue a blocking advisory before committing.
  Positive regression: buy planter without kit, plant, expect no
  `PLANTER_UNCALIBRATED` before 365 days. Negative: plant at day 366 without
  recalibration and expect the 12% population error.
