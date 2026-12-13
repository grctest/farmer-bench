# Stage 6 - Settings and calibration

Verdict: **Partial** (source-verified). Calibration consequences are live, but a mower-kind machine is stamped with the *combine* calibration kind at purchase because the stamp keys off the `harvest` capability rather than the machine kind, and no cut-height/blade-tolerance setting exists on the tool surface.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Calibration kinds include `mower` | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | source-verified | Pass |
| 365-day mower interval | `#CALIBRATION_INTERVAL_DAYS.mower = 365` | source-verified | Pass |
| Calibration consequences run at Night | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` called from `createMachinerySystem` | source-verified | Pass |
| Calibration tool exists and prices work | `calibrate_equipment` in `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`; requires a catalog-applicable kind | source-verified | Pass |
| Purchase stamps the right kind | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` maps `harvest` -> `combine` regardless of `kind`, so the flower cutter is stamped with combine calibration | source-verified | **Fail** |
| Cut-height / blade-tolerance setting exists | no such argument in `configure_machine` or `calibrate_equipment`; the only cutter settings are generic machine fields | source-verified | **Fail** |
| A bad setting is disclosed before acreage | n/a - no cutter-specific setting to validate | source-verified | - |

## Trace

`buy_machine` -> `deliveredCalibrationDays(capabilities, ordinal)` -> `calibrationDays.combine` -> Night `applyCalibrationConsequences` (kind by stamped key) -> `get_machinery_status.calibrationDays` -> `calibrate_equipment` resets via `kitCalibrationDays`.

## Findings

- `FC-L1` (Low): capability-based calibration stamping mislabels a mower as a combine. See [findings-and-fixes.md](findings-and-fixes.md).
