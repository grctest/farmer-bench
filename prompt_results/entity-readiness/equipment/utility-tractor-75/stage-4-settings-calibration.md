# Stage 4 — Settings and calibration — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: calibration kinds and 365-day intervals | `engine/calibration.ts#CALIBRATION_KINDS:45`, `#CALIBRATION_INTERVAL_DAYS:82` |
| source-verified: Night consequences from overdue calibration | `engine/machinery-system.ts#applyCalibrationConsequences:972` |
| source-verified: planter seed error / uneven emergence penalties | `engine/calibration.ts#planterSeedErrorPct:333`, `#unevenEmergencePenaltyPct:203` |
| source-verified: configure records chosen implement | `tools/registry/machinery-configure.ts:229-249` |

## Full implementation trace

**Public tool/action.** `calibrate_equipment` and `configure_machine`.

**Registration/availability.** Calibration is phase-gated and kind-specific; the tyre/planter 365-day intervals are published from state.

**Handler → engine mutation.** `calibrate_equipment` stamps the kind's calibration day, resetting the clock. At Night, `applyCalibrationConsequences` checks `calibrationOverdue(kind, stamp, now)` for work orders that progressed this tick; an overdue paired planter yields `planterSeedErrorPct(true)` and an `unevenEmergencePenaltyPct` notice, and an uncalibrated planter is treated as overdue by construction. `configure_machine` persists the chosen attachment/header rather than trusting a caller label.

**Scheduler/Night.** Consequences are posted by the Night machinery pass (`machinery-system.ts:516`), not a dead notice.

**Persisted state/invariants.** Calibration stamps and configured IDs persist across ticks and years.

**Observation/alert.** Notices name `calibrate_equipment` as the enabling tool.

**Ledger/NAV/settlement.** A stale calibration changes persisted crop outcomes; no material consequence is caller-supplied.

## Conclusion

Calibration and configuration are live and consequential. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
