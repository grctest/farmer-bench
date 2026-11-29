# Stage 4 — Settings and calibration — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `calibrate_equipment` requires catalog-applicable kind | `machinery-logistics.ts#calibrateToolEntry:107`; `entity-readiness-implementation.md:41` |
| source-verified: `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` (tyres 365, planter 365) | `calibration.ts:45,82` |
| source-verified: overdue planter error reaches persisted stand | `calibration.ts#planterSeedErrorPct:333`; `crop-completion.ts#applyCropWorkOrderCompletion` (`entity-readiness-implementation.md:43`) |
| source-verified: `configure_machine` records chosen implement | `machinery-configure.ts:31` |
| source-verified: over-tier attachment refused | `machinery.ts#checkMachineConfigure:701` |

## Full implementation trace

**Public tool/action.** `calibrate_equipment`, `configure_machine`.

**Registration/availability.** Calibration requires a valid kind; configuration validates tier/mount/required power.

**Handler → engine mutation.** Calibration resets the last-calibrated clock; configuration stamps the implement/options; overdue consequences are posted at Night through `applyCalibrationConsequences` (`machinery-system.ts:972`).

**Scheduler/Night.** Night pass applies overdue planter population error to the stand (`entity-readiness-implementation.md:43`).

**Persisted state/invariants.** Calibration day, configuration stamp, stand quality persist.

**Observation/alert.** Status and observation disclose calibration due/overdue.

**Ledger/NAV/settlement.** Overdue error changes graded crop outcomes, not a notice.

## Conclusion

Calibration and configuration reset clocks and change persisted outcomes. Evidence class: **source-verified**; no dispatcher probe.
