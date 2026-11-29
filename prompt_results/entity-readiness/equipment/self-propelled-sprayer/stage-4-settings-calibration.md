# Stage 4 — Settings and calibration — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `CALIBRATION_INTERVAL_DAYS` sprayer = 180 | `calibration.ts#CALIBRATION_INTERVAL_DAYS:82,86` |
| source-verified: overdue sprayer → `sprayerOverapplyPct` + `overlapWastePct` | `calibration.ts#sprayerOverapplyPct:338`, `#overlapWastePct:357` |
| source-verified: `applyCalibrationConsequences` runs at Night into `crop_protection` | `machinery-system.ts#applyCalibrationConsequences:972` |
| source-verified: `SPRAYER_UNCALIBRATED` notice has a live caller, not a dead string | `machinery-system.ts:1058` |
| source-verified: `calibrate_equipment` resets the clock | `machinery-logistics.ts#calibrateToolEntry:107`; `calibration.ts:166` |

## Full implementation trace

**Public tool/action.** `calibrate_equipment` (`machinery-logistics.ts:107`).

**Registration/availability.** Calibration requires a catalog-applicable `kind`.

**Handler → engine mutation.** Calibration resets the sprayer's last-calibrated day; `calibrationOverdue` (`calibration.ts:302`) detects the 180-day lapse.

**Scheduler/Night.** `applyCalibrationConsequences` (`machinery-system.ts:972`) posts over-application and overlap waste to `crop_protection` and emits the `SPRAYER_UNCALIBRATED` drift notice (`:1058`).

**Persisted state/invariants.** Calibration day, waste postings, notice persist.

**Observation/alert.** Status/observation disclose calibration due/overdue and drift notice.

**Ledger/NAV/settlement.** Waste changes chemical/crop state at Night, not a dead notice.

## Conclusion

Sprayer calibration is live and consequential; the prior "dead notice" claim is resolved. Evidence class: **source-verified**; no dispatcher probe.
