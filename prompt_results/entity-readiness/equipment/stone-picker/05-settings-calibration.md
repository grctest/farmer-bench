# 05 — Settings and calibration

Stage verdict: **Fully functional (source-verified)** — no fake calibration
interval is invented for the picker.
No runtime probe was performed.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Calibration kinds | closed list: planter, sprayer, combine, tyres, cultivator_depth, irrigation, tmr_mixer, thermostat, milking_parlor, mower, baler, mulcher | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | source-verified |
| Intervals | planter 365, sprayer 180, combine 365, tyres 365, … | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | source-verified |
| Picker applicability | `calibrationKindsForMachine` returns `[]` for `kind: 'stone_picker'` | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` | source-verified |
| Picker calibration refused | `calibrate_equipment` returns `CALIBRATION_NOT_APPLICABLE` with `reason: 'this implement has no calibration routine'` | same | source-verified |
| No fake overdue | `applyCalibrationConsequences` skips a machine with no `calibrationDays` unless op is plant/till/bale_forage/bale_straw | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | source-verified |
| Real consequence exists | sprayer over-application waste posts a ledger debit; planter population error; irrigation pivot uniformity reduction; mower forage quality; etc. | same function | source-verified |
| Traded settings for a picker | none exposed (no screen size/depth/tyre setting on the picker row); `configure_machine` can stamp `implementWeightKg`, `tyrePressureKpa`, `trafficLaneId` generically if supplied | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | source-verified |
| Bad setting disclosed before work | non-applicable calibration is refused at call time; wet/frozen conditions are disclosed via field observation and the scheduler pause rather than after the fact | `availableTools`/`get_field_status`; `STONE_PICK_POOR_CONDITION` | source-verified |

## Trace

- **Tool**: `calibrate_equipment` (`order 69`, `'M/A/E'`), `configure_machine`
  (`order 47.5`, `'M/A/E'`).
- **Handler**: `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`;
  `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`.
- **Engine mutation**: a valid calibration writes `machine.calibrationDays[kind]`
  and consumes worker hours; `applyCalibrationConsequences` runs per tick in
  `createMachinerySystem` and posts real effects (sprayer waste, etc.).
- **Scheduler/Night**: `applyCalibrationConsequences` is called on every tick,
  after the wear pass, inside `createMachinerySystem`.
- **Persisted state**: `machine.calibrationDays`, `machine.configure`.
- **Observation/alert**: observation publishes calibration status/overdue flags;
  `CALIBRATION_STATUS` notice when `extendedSystems.calibration` exists.
- **Ledger**: sprayer waste posts `crop_protection`/`cash`; calibration itself
  charges no direct cash (worker hours through labour).
- **Invariants**: calibration map shape validated by the machine invariants.

## Notes

- The stone picker is a T1 tractor-mounted implement with no calibration
  routine, so the 365-day/180-day tables never manufacture an overdue alert or a
  performance debit for it.
- Generic `configure_machine` settings (`implementWeightKg`, `tyrePressureKpa`,
  `trafficLaneId`) are accepted but are only consumed in the planting/tillage
  paths; for the stone picker they are inert labels, not a misapplied penalty.
