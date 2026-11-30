# Gate 3 — Progressive and bounded (sprayers and application)

Efficacy, contamination, resistance, injury, wear, fuel and penalties worsen under explicit clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Uncalibrated overapply 15 pct bounded at settlement | `src/farmbench/engine/calibration.ts#UNCALIBRATED_SPRAY_OVERAPPLY_PCT`, `#sprayerOverapplyPct` |
| Registration/availability | Sprayer fuel uplift 5 pct when overdue; rate error bounded | `src/farmbench/engine/calibration.ts#UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT`, `#sprayerAppliedRateErrorPct` (committed-artifact) |
| Handler | Resistance accrues 0.06 per same-mode pass with trip logic | `src/farmbench/engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `#RESISTANCE_SAME_MODE_TRIP` (committed-artifact), `#resistanceFactorAfterSpray` (committed-artifact) |
| Engine mutation | Resistance stamped after pass; cross-field uplift bounded | `src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass`, `#crossFieldResistanceUplift` |
| Scheduler/Night caller | Breakdown hazard scales with condition/hours/neglect | `src/farmbench/engine/machinery.ts#breakdownHazard`, `#rollBreakdown` |
| Persisted state | Off-farm spread scope fixed to farm_only by design | `src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE` |
| Observation/alert | REI timing derived from bounded hours conversion | `src/farmbench/engine/application-constraints.ts#reiUntilTickFromHours` (committed-artifact), `#reiEntryOutcome` in crop-interventions |
| Recovery action | Repair quotes/delays/downtime bounded integers | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays` |
| Buyer/disposal gate | Fire cleanup 4,500c fixed; spill quote/share bounded | `src/farmbench/engine/emergency-response.ts#MACHINE_FIRE_CLEANUP_COST_CENTS`, `src/farmbench/engine/machinery.ts#machineSpillCleanupQuoteCents`, `#machineSpillSpreadShare` |
| Ledger/NAV settlement | Storage efficacy and spray multiplier bound expired-stock effects | `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor`, `#sprayEfficacyMultiplier`, `#inventoryPesticide` (committed-artifact) |

Verdict: Holds.
Evidence class: source-verified.
