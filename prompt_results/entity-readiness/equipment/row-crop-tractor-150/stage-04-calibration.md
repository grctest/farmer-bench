# Stage 4 - Settings and calibration

Verdict: **Fully functional**, with one Low notice overclaim (RT1-07).

## Claim under test

`calibrate_equipment` resets the clock; an overdue paired planter changes a persisted outcome via
`planterSeedErrorPct`, `overlapWastePct` or `unevenEmergencePenaltyPct`; `configure_machine`
records the chosen implement rather than trusting a caller label.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Tractor routines = tyres only | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (60-105), `tractor: ['tyres']` | source-verified |
| Tyre interval 365 days | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (84-100) | source-verified |
| Clock resets | `calibrate_equipment` (`machinery-logistics.ts` 115-300); `calibrationOverdue` (`calibration.ts` 173-190) | source-verified |
| Overdue tyres raise burn 8% | `machinery-system.ts#regimeFuelUplift` (1002-1030); `calibration.ts#tyreFuelUpliftPct` (363-366) | source-verified |
| Paired planter consequences | `machinery-system.ts#applyCalibrationConsequences` (1234-1500): planter notice + `planterSeedErrorPct`; `unevenEmergencePenaltyPct` (`calibration.ts` 205); sprayer `overlapWastePct` (`calibration.ts` 359) | source-verified |
| Calibration is per working machine | 1257-1262 resolves `workingMachineId`; the planter's own stamp is checked | source-verified |
| Configure stores resolved ids | `machinery-configure.ts` 225 via `checkMachineConfigure` | source-verified |

## Finding RT1-07 (Low)

`TYRES_UNCALIBRATED` claims "compaction risk" (`machinery-system.ts` 1473-1483) but only the fuel
uplift is applied. Fix: remove the clause or apply bounded compaction. Positive regression: the
notice lists only applied effects. Negative regression: overdue tyres still raise burn 8%.

## Notes

The 150-hp tractor cannot itself run a planter calibration: the planter is a separate machine and
`applyCalibrationConsequences` checks the working implement. An overdue paired planter therefore
does reach a persisted stand outcome, exactly as the brief asks.
