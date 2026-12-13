# Stage 5: Settings and calibration

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`:47-60`) includes `mower` (interval 365, `:96`). |
| Purchase stamps | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (`:336-353`) stamps only plant/spray/harvest, so a fresh cutter has no mower stamp and the consequence loop skips it (`machinery-system.ts:1234-1260`). |
| Overdue default | `#calibrationOverdue` (`:304-332`): a missing stamp is overdue once a stamp record exists. |
| Mower settings | `src/farmbench/engine/calibration.ts#MowerSettings` (`:109-113`): cutting height mm, conditioner engaged, windrow width m. |
| Consequence | `applyCalibrationConsequences` `mow_forage` + `overdue('mower')` branch applies `mowerCutQualityLossPct` to the windrow quality and emits `MOWER_UNCALIBRATED` (`machinery-system.ts:1330-1375`). |
| Disclosure | `get_machinery_status` publishes `calibrationDays` and configure settings; the notice names `calibrate_equipment` with kind mower. |
| Tyre pressure | Persisted via `configure_machine`, feeds compaction. |
| Persisted state | `machine.calibrationDays`, `machine.mowerSettings`, `machine.configure`. |
| Ledger / NAV | Calibration fee posts through `calibrate_equipment`; quality loss hits bale value. |
| Evidence class | source-verified. |

## Assessment

The mower is a real calibration kind with a bounded quality consequence, but it
is only reachable after an explicit calibration stamp: a never-calibrated cutter
is skipped rather than charged a fake interval, which matches the "no bogus
interval" requirement. Once stamped, an overdue mower loses quality and says so
with the enabling tool.

## Gaps

None.
