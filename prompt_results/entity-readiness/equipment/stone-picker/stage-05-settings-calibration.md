# Stage 5: Settings and calibration

Verdict: **Functional** (no fake overdue interval for the picker).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`calibration.ts:47-60`): planter, sprayer, combine, tyres, cultivator_depth, irrigation, tmr_mixer, thermostat, milking_parlor, mower, baler, mulcher. No stone-picker kind exists. |
| Interval table | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (`calibration.ts:84-99`): planter 365, sprayer 180, combine 365, tyres 365 (plus the other kinds). |
| Purchase stamps | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (`machinery.ts:336-353`): only `plant → planter`, `spray → sprayer`, `harvest → combine`. A `stone_pick` machine receives no stamp. |
| Overdue semantics | `src/farmbench/engine/calibration.ts#calibrationOverdue` (`calibration.ts:304-332`): a missing stamp counts as overdue. |
| Consequence gate | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (`machinery-system.ts:1234-1260`): skips a machine with no `calibrationDays` unless the order is plant/till/bale, so a stone-pick pass reaches no tyre/depth/screen branch. |
| Configure surface | `src/farmbench/tools/registry/machinery-configure.ts#configureToolEntries`: `tyrePressureKpa`, combine `sieveOpeningMm`, mower settings, factory options. Factory options with a capability requirement cannot be fitted to a `stone_pick` machine (`factoryOptionCapabilityMismatch`). |
| Persisted state | `machine.calibrationDays`, `machine.configure` (`tyrePressureKpa`, `installedOptions`, `implementWeightKg`). |
| Observation | `get_machinery_status` publishes `calibrationDays` and `configure`. |
| Ledger / NAV | Calibration fees post when `calibrate_equipment` runs; no picker-specific calibration exists to charge. |
| Evidence class | source-verified. |

## Assessment

Because `stone_pick` maps to no calibration kind, the picker is never stamped
and the calibration-consequence loop skips it before the tyres check. It
therefore cannot accrue a fabricated overdue interval or a spurious
`TYRES_UNCALIBRATED` notice. Tyre pressure remains a real, persisted setting on
`configure_machine` and feeds the compaction inputs through
`machinePhysicsForOrder` (`src/farmbench/engine/crop-operations.ts:390-446`).
There is no screen-size or working-depth setting for a stone picker in the
catalog or the configure schema, so nothing is silently invented.

## Gaps

None.
