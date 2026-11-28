# Stage 4 — Settings and calibration — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: kinds and 365-day intervals | `engine/calibration.ts#CALIBRATION_KINDS:45`, `#CALIBRATION_INTERVAL_DAYS:82` |
| source-verified: Night consequences and penalties | `engine/machinery-system.ts#applyCalibrationConsequences:972`; `engine/calibration.ts#planterSeedErrorPct:333`, `#unevenEmergencePenaltyPct:203` |
| source-verified: configure records implement | `tools/registry/machinery-configure.ts:229-249` |

## Trace

`calibrate_equipment` resets the 365-day clock; `applyCalibrationConsequences` at Night checks `calibrationOverdue` for progressed orders and posts persisted paired-implement penalties (`planterSeedErrorPct`/`unevenEmergencePenaltyPct`), treating a never-calibrated planter as overdue. `configure_machine` persists the chosen attachment/header rather than a caller label. Evidence class: **source-verified**; no dispatcher probe.
