# Stage 5: Settings and calibration

Verdict: **Functional** (no fabricated hoe interval).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`:47-60`): no hoe/weeder kind. |
| Intervals | `#CALIBRATION_INTERVAL_DAYS` (`:84-99`): planter 365, sprayer 180, combine 365, tyres 365, plus others. |
| Purchase stamps | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (`:336-353`): only plant/spray/harvest. |
| Overdue default | `#calibrationOverdue` (`:304-332`). |
| Consequence gate | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (`:1234-1260`) skips an unstamped machine unless the order is plant/till/bale. |
| Tool spacing / depth | No hoe-specific spacing or depth schema is exposed; the row fit is gated at activation (stage 3), so nothing is promised that is not checked. |
| Tyre pressure | `configure_machine` persists `tyrePressureKpa`, feeding compaction. |
| Disclosure | Refusals name the field, row spacing, crop and stage before any injury is booked (`registry-work-order-activation.ts:843-900`). |
| Persisted state | `machine.calibrationDays`, `machine.configure`. |
| Evidence class | source-verified. |

## Assessment

No fake interval exists for the hoe: it receives no calibration stamp and the
consequence loop skips it. A misaligned or too-deep setting is disclosed by the
activation gate rather than surfacing later as unexplained crop injury.

## Gaps

None.
