# Stage 5: Settings and calibration

Verdict: **Functional** (no fabricated weeder interval).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`:47-60`): no weeder kind. |
| Intervals | `#CALIBRATION_INTERVAL_DAYS` (`:84-99`): planter 365, sprayer 180, combine 365, tyres 365, plus cultivator_depth/irrigation/mower/baler/mulcher/etc. |
| Purchase stamps | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (`:336-353`): only plant/spray/harvest. A `weed` machine gets none. |
| Overdue default | `#calibrationOverdue` (`:304-332`). |
| Consequence gate | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (`:1234-1260`): skips a machine with no `calibrationDays` unless the order is plant/till/bale. |
| Working depth / tine spacing | Till settings (`depthCm`, `passes`, `shankSpacingCm`) are validated on the till path; no weeder-specific depth/tine schema is exposed, so nothing is promised. |
| Tyre pressure | `configure_machine` `tyrePressureKpa` persists and feeds compaction. |
| Persisted state | `machine.calibrationDays`, `machine.configure`. |
| Observation | `get_machinery_status` `calibrationDays`, `configure`. |
| Evidence class | source-verified. |

## Assessment

The weeder maps to no calibration kind, so it is never stamped and the
consequence loop skips it before the tyres branch: no fake overdue interval and
no unexplained notice. A mis-set operation depth is disclosed at booking (the
till-path schema) rather than surfacing later as a weed surge.

## Gaps

None.
