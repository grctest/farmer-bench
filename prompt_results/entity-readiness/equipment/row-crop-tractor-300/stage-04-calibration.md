# Stage 4 - Settings and calibration

Verdict: **Fully functional**, with one Low notice overclaim (RT3-07).

## Claim under test

`calibrate_equipment` resets the clock; overdue paired-implement calibration changes a persisted
outcome; `configure_machine` records the chosen implement from state, not a caller label.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Tractor routine = tyres | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (60-105), `tractor: ['tyres']` | source-verified |
| Tyre interval 365 | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (84-100) | source-verified |
| Clock resets | `calibrate_equipment` (115-300); `calibrationOverdue` (173-190) | source-verified |
| Overdue tyres 8% burn uplift | `machinery-system.ts#regimeFuelUplift` (1002-1030); `calibration.ts#tyreFuelUpliftPct` (363-366) | source-verified |
| Paired planter/combine consequences | `machinery-system.ts#applyCalibrationConsequences` (1234-1500); `planterSeedErrorPct`, `unevenEmergencePenaltyPct` (`calibration.ts` 205), `overlapWastePct` (359) | source-verified |
| Configure stores resolved ids | `machinery-configure.ts` 225 | source-verified |

## Finding RT3-07 (Low)

The `TYRES_UNCALIBRATED` notice claims "compaction risk" (`machinery-system.ts` 1473-1483) but
only the fuel uplift is applied. Fix: remove the clause or apply bounded compaction. Positive
regression: the notice lists only applied effects. Negative regression: overdue tyres still raise
burn 8%.
