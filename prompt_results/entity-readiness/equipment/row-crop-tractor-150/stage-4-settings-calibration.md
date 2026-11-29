# Stage 4 — Settings and calibration — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `calibrate_equipment` requires catalog-applicable kind | `machinery-logistics.ts#calibrateToolEntry:107` |
| source-verified: `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` (planter 365, tyres 365) | `calibration.ts:45,82` |
| source-verified: overdue planter → `planterSeedErrorPct`, `overlapWastePct`, `unevenEmergencePenaltyPct` | `calibration.ts:333,357,203`; `crop-completion.ts` via `entity-readiness-implementation.md:43` |
| source-verified: `configure_machine` records implement | `machinery-configure.ts:31` |
| source-verified: mismatched implement refused | `machinery.ts#checkMachineConfigure:701` |

## Full implementation trace

**Public tool/action.** `calibrate_equipment`, `configure_machine`.

**Registration/availability.** Calibration needs a valid kind; configuration validates tier/mount/power.

**Handler → engine mutation.** Calibration resets the clock; configuration stamps the implement; overdue consequences applied at Night via `applyCalibrationConsequences` (`machinery-system.ts:972`).

**Scheduler/Night.** Night pass folds an overdue planter's population error into the persisted stand.

**Persisted state/invariants.** Calibration day, configuration, stand quality persist.

**Observation/alert.** Status/observation disclose calibration due/overdue.

**Ledger/NAV/settlement.** Overdue error changes graded outcomes, not a notice.

## Conclusion

Calibration resets clocks and changes persisted outcomes; configuration records the chosen implement. Evidence class: **source-verified**; no dispatcher probe.
