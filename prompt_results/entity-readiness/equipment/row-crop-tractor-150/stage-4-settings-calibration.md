# Stage 4 — Settings and calibration — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: kinds and 365-day planter/tyres intervals | `engine/calibration.ts#CALIBRATION_KINDS:45`, `#CALIBRATION_INTERVAL_DAYS:82` |
| source-verified: Night consequences | `engine/machinery-system.ts#applyCalibrationConsequences:972` |
| source-verified: planter seed error / uneven emergence | `engine/calibration.ts#planterSeedErrorPct:333`, `#unevenEmergencePenaltyPct:203` |
| source-verified: configure records implement | `tools/registry/machinery-configure.ts:229-249` |

## Trace

`calibrate_equipment` stamps the kind's calibration day, resetting the 365-day clock. At Night `applyCalibrationConsequences` checks `calibrationOverdue` for orders that progressed this tick; an overdue paired planter yields a persisted population-error/uneven-emergence notice on crop state, and an uncalibrated planter is overdue by construction. `configure_machine` persists the chosen implement/header. Calibration consequences are posted at `machinery-system.ts:516`, not a dead string. Evidence class: **source-verified**; no dispatcher probe.
