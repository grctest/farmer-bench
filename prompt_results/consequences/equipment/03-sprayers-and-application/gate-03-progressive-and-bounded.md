# Gate 03 — progressive-and-bounded

Progressive and bounded — elapsed time, repeated exposure or worsening conditions produce documented degradation with sane clamps, integer settlement and no instant arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `calibrate_equipment` (sprayer + tyres); spray work orders executed at error rates | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`; `#calibrationKindsForMachine` |
| Registration/availability predicate | `calibrationOverdue` gates stale sprayer/tyre calibrations | `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Handler | Overapply and fuel-uplift factors read at application and burn time | `src/farmbench/engine/calibration.ts#sprayerOverapplyPct`; `#calibrationFuelUpliftPct` |
| Engine mutation | Uncalibrated overapply pct, applied-rate error, fuel uplift, storage efficacy decay, resistance stepping | `src/farmbench/engine/calibration.ts#UNCALIBRATED_SPRAY_OVERAPPLY_PCT`; `#sprayerAppliedRateErrorPct`; `#UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT`; `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor`; `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` |
| Scheduler/Night caller | Scheduler applies calibration consequences on work execution | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` |
| Persisted state | Calibration timestamps, product inventory decrement, resistance/carryover counters, fuel reserve | calibration registry; `RESISTANCE_SAME_MODE_TRIP` trip counter |
| Observation/alert | Service/calibration-due alerts disclose overdue kinds and the enabling calibrate tool | calibration/service alerts with `enablingTool` |
| Recovery action | Calibration resets overdue flags for a fee; effects bounded per application | `calibrate_equipment` handler; once-only application |
| Buyer/disposal gate | Efficacy loss flows to yield/grade and dockage rather than bypassing valuation | `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Integer-cent product/fuel/fee postings; no fractional compounding | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partially functional

Evidence class: source-verified
