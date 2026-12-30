# 5. Settings and calibration

## Scope anchor

A weeder is not a planter/sprayer/combine. Verify `CALIBRATION_KINDS` /
`CALIBRATION_INTERVAL_DAYS` do not invent a bogus overdue interval for a weeder,
while working depth, tine spacing and tyre pressure are checked where exposed.
`applyCalibrationConsequences` changes state for a genuine tolerance breach and
a mis-set depth is disclosed before the acreage is worked.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Calibration kinds | `engine/calibration.ts#CALIBRATION_KINDS` (line 43) | `planter, sprayer, combine, tyres, cultivator_depth, irrigation, tmr_mixer, thermostat, milking_parlor, mower, baler, mulcher`. No weeder routine. | source-verified |
| Intervals | `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (line 78) | planter 365, sprayer 180, combine 365, tyres 365, cultivator_depth 365, irrigation 180, tmr_mixer 180, thermostat 180, milking_parlor 180, mower 365, baler 365, mulcher 365. | source-verified |
| Per-machine kinds | `tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (lines 95-115) | Maps catalog kind: tractor→tyres, mower→mower+tyres, combine→combine+tyres, sprayer→sprayer+tyres, truck/loader→tyres, tillage→cultivator_depth. `weeder` maps to none, so `get_machinery_status` publishes no calibration rows and no overdue flag for the weeder. | source-verified |
| Calibration tool | `management` `calibrate_equipment` (machinery-logistics.ts line 122) | Requires a kind in `CALIBRATION_KINDS`; a machine with no such routine is refused and does not stamp a phantom interval. | source-verified |
| Consequence engine | `engine/machinery-system.ts#applyCalibrationConsequences` (line 1288) | Runs on live progress; only acts for sprayer/planter/irrigation/tyre/cultivator overdue kinds (or machines with a `calibrationDays` stamp). A `weed` order is not touched: no bogus weed calibration penalty. | source-verified |
| Tyre pressure | `tools/registry/machinery-configure.ts` (lines 572-585, 725) | `configure_machine` accepts `tyrePressureKpa` and bounds it to `MACHINE_PHYSICS_BOUNDS.minTyrePressureKpa..maxTyrePressureKpa`; persisted on the machine's configure block. | source-verified |
| Working depth | `start_work_order` `depthCm` / `workingDepthCm` (`registry-work-orders.ts` ~1008) | Accepted for tillage and bounded 0.1–20 cm; not applicable to a weeder (no depth setting). Out-of-range values are refused before any state write. | source-verified |
| Tine spacing | — | Not exposed for a weeder (no engine setting or catalog field). The prompt says "where exposed"; this is not exposed, and no bogus default is invented. | source-verified |

## End-to-end trace

`get_machinery_status` → `calibration` rows = `[]` for the weeder (no
`calibrationDays` stamp). `configure_machine` → persists bounded tyre pressure
on the tractor. `applyCalibrationConsequences` → skips implements with no
calibration kind. No calibration state exists for a weeder, so no overdue clock
can be invented.

## Verdict

**Fully functional (source-verified)** for "no bogus weeder calibration"; the
settings exposed (tyre pressure, tillage depth) are engine-validated.

## Related findings

- None specific to calibration. The observation gap F-01 is unrelated.
