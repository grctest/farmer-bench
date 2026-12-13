# Stage 4 - Settings and calibration

Verdict: **Fully functional**, with one Low notice overclaim.

## Claim under test

`calibrate_equipment` with `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` really resets the
clock; an overdue calibration changes a persisted outcome; `configure_machine` records the chosen
implement rather than trusting a caller label.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Tractor calibration kinds | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (60-105): `tractor: ['tyres']` | source-verified |
| Tyre interval 365 days | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (84-100), `tyres: 365` | source-verified |
| Calibration resets the clock | `calibrate_equipment` (`machinery-logistics.ts` 115-300) stamps `calibrationDays[kind]`; `calibrationOverdue` (`calibration.ts` 173-190) reads it | source-verified |
| Overdue tyres raise fuel burn | `machinery-system.ts#regimeFuelUplift` (1002-1030) with `calibration.ts#calibrationFuelUpliftPct` (383-400) and `#tyreFuelUpliftPct` (363-366, 8%) | source-verified |
| Overdue tyres are noticed | `machinery-system.ts` 1473-1483 (`TYRES_UNCALIBRATED`) | source-verified |
| Frozen day / laid-up machine refused | `machinery-logistics.ts` 160-190 (`MACHINE_LAID_UP`, freezing rejection) | source-verified |
| Configure stores the implement from state | `configure_machine` (`machinery-configure.ts` 225) calls `checkMachineConfigure` on catalog records and stamps the resolved ids | source-verified |

## Finding UT-07 (Low)

The `TYRES_UNCALIBRATED` notice says soft tyres "raise fuel burn and compaction risk"
(`machinery-system.ts` 1473-1483), but only the fuel uplift is applied; no compaction state is
written from tyre calibration. Fix: drop the compaction clause or apply a bounded compaction
effect. Positive regression: the notice lists only effects present in state. Negative regression:
overdue tyres still raise fuel burn by 8%.

## Notes

For this machine the only calibration routine is `tyres`, so the prompt's "365-day tyre interval"
is exact. Overdue tyre calibration is not a dead string: it changes fuel burn and posts a notice.
