# Gate 3 — Progressive and bounded (planters and seeding)

Seed error, emergence loss, wear, fuel, compaction and breakdown worsen under explicit clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Uncalibrated planter adds bounded 12 pct seed error | `src/farmbench/engine/calibration.ts#UNCALIBRATED_SEED_ERROR_PCT`, `#planterSeedErrorPct` |
| Registration/availability | Uncalibrated planter fuel uplift 8 pct; combine/sprayer uplifts separate | `src/farmbench/engine/calibration.ts#UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT`, `#calibrationFuelUpliftPct` |
| Handler | Emergence penalty is a bounded function of seed error | `src/farmbench/engine/calibration.ts#unevenEmergencePenaltyPct`, `#seedRateErrorPct` |
| Engine mutation | Breakdown hazard scales with condition/hours/neglect/cold | `src/farmbench/engine/machinery.ts#breakdownHazard`, `#rollBreakdown`, `#machineryNeglectUpliftPct` |
| Scheduler/Night caller | Late planting voids yield by bounded 0.7 factor; replant gated | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR`, `#replantTriggered`, `#calibratedPlantingYieldFactor` |
| Persisted state | Crusting loss fraction and soil-temp gate bound cold/wet emergence | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#calibratedPlantingSoilTempGate` |
| Observation/alert | Overdue calibration/service flags derive from persisted ordinals | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `src/farmbench/engine/machinery.ts#machineServiceOverdue` |
| Recovery action | Repair quotes, parts delays, downtime days bounded integers | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays` |
| Buyer/disposal gate | Fire cleanup 4,500c fixed; spill quote/share bounded | `src/farmbench/engine/emergency-response.ts#MACHINE_FIRE_CLEANUP_COST_CENTS`, `src/farmbench/engine/machinery.ts#machineSpillCleanupQuoteCents`, `#machineSpillSpreadShare` |
| Ledger/NAV settlement | Repair nets gain vs cost; NAV deterministic | `src/farmbench/engine/machinery.ts#repairValueGainCents`, `#repairNetNavCents`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
