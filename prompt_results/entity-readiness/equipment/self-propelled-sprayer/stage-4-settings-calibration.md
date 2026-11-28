# Stage 4 — Settings and calibration — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 180-day sprayer interval | `engine/calibration.ts#CALIBRATION_KINDS:45`, `#CALIBRATION_INTERVAL_DAYS:82` |
| source-verified: overapply/overlap helpers | `engine/calibration.ts#sprayerOverapplyPct:338`, `#overlapWastePct:357` |
| source-verified: Night consequences post to crop_protection with `SPRAYER_UNCALIBRATED` | `engine/machinery-system.ts#applyCalibrationConsequences:972,1011-1062` |

## Trace

`calibrate_equipment` resets the 180-day sprayer clock. At Night, `applyCalibrationConsequences` checks `overdue('sprayer')` for progressed spray orders, computes `sprayerOverapplyPct(true)` and `overlapWastePct(true)`, posts the extra chemical cost to `crop_protection`, writes efficacy stamps, and emits the `SPRAYER_UNCALIBRATED` notice with the error share. The notice is posted to state from persisted calibration state, not a dead string; `calibrate_equipment` is the recovery. Evidence class: **source-verified**; no dispatcher probe.
