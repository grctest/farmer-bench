# Stage 6 — Settings and calibration

**Stage verdict: Partially functional** (no bogus flower-specific interval is invented; a genuine mower cut-height tolerance exists but is applied only to forage mowing, not to flower cuts — FC-CAL-FLOWER).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| No invented flower-cutter calibration interval | source-verified | `calibration.ts#CALIBRATION_KINDS` (39) and `#CALIBRATION_INTERVAL_DAYS` (76) contain `mower` (365 d) but no `flower_cutter` key |
| Genuine cut-height/blade tolerance exists for a mower | source-verified | `calibration.ts#MOWER_CUTTING_HEIGHT_TARGET_MM = 70`, `#MOWER_CUTTING_HEIGHT_TOLERANCE_MM = 20`, `#mowerCutQualityLossPct` (118), `MowerSettings` on `MachineState` |
| `applyCalibrationConsequences` changes state for a real breach | source-verified | `machinery-system.ts#applyCalibrationConsequences` (1215) posts over-application waste for sprayer, seed/quality errors for planter/till, and a bounded quality loss for `mow_forage` (1367–1405) |
| Bad cut-height setting is not disclosed before a flower cut | source-verified | the mower branch is gated on `order.operation === 'mow_forage'` (line 1367); flower cuts are `harvest` operations, so no cut-height consequence or pre-cut disclosure applies |
| `calibrate_equipment` requires a catalog-applicable kind | source-verified | `machinery-logistics.ts#calibrateToolEntry` rejects kinds not in `CALIBRATION_KINDS` |

## Complete trace

- **Public tool/action and exact schema.** `calibrate_equipment` with `kind` drawn from the closed `CALIBRATION_KINDS`; `get_machinery_status` reports `calibrationDays` per machine. The flower cutter's `kind` is `mower`, so `kind: 'mower'` is the only applicable routine.
- **Registration and availability predicate.** `calibrate_equipment` is provider-visible in `machineryToolEntries`; `calibrateToolEntry` validates the kind against the catalog-applicable set before any condition/NAV write.
- **Handler → engine mutation.** `calibrate_equipment` stamps `calibrationDays[kind]`; night `applyCalibrationConsequences` detects overdue routines and posts bounded ledger debits/quality effects for the operations it covers (`spray`, `plant`, `till`, `mow_forage`, `bale_*`).
- **Scheduler/Night caller.** Night machinery system calls `applyCalibrationConsequences(next, clock, seed)` every tick (machinery-system.ts:665).
- **Persisted state and invariants.** `machine.calibrationDays`, `machine.mowerSettings`, ledger postings bounded by once-keyed notices; `assertStateInvariants` post-invoke.
- **Observation/alert.** Overdue routines emit notices naming the enabling tool (e.g. `calibrate_equipment with kind mower`); flower-cut observation does not surface a cut-height/blade setting.
- **Ledger/NAV settlement.** For forage mowing an out-of-tolerance setting reduces feed quality; for flower cuts the grade is stand-derived (`flowerHarvestGrade`), so a bad blade setting cannot appear as lost stem quality — but it also cannot be seen or priced.
- **Exact source symbols.** `calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#MowerSettings`, `#MOWER_CUTTING_HEIGHT_TARGET_MM`, `#MOWER_CUTTING_HEIGHT_TOLERANCE_MM`, `#mowerCutQualityLossPct`; `machinery-system.ts#applyCalibrationConsequences` (1367–1405); `machinery-logistics.ts#calibrateToolEntry`; `flower-quality.ts#flowerHarvestGrade`.

## Finding in this stage

- **FC-CAL-FLOWER** (Low): the flower cutter has no exposed/settled cut-height or blade-tolerance check; the mower tolerance is forage-only. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
