# Gate 3 — Progressive and bounded (combines and headers)

Rotor/shatter/crack/stone/moisture loss, wear, fuel, downtime, spoilage and debt worsen under explicit clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Extreme concave/fan/rotor/speed settings scale loss within windows | `src/farmbench/engine/machinery.ts#combineRotorLossPct`, `#crackedGrainDockPct`, `src/farmbench/engine/harvest.ts#combineLossFromSettings` |
| Registration/availability | Uncalibrated combine fuel uplift 5 pct bounded | `src/farmbench/engine/calibration.ts#UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT`, `#calibrationFuelUpliftPct` |
| Handler | Rock ingestion fixed at 25,000c plus 2 downtime days | `src/farmbench/engine/harvest.ts#ROCK_INGESTION_DAMAGE_CENTS`, `#ROCK_INGESTION_DOWNTIME_DAYS`, `#rockIngestionOutcome` |
| Engine mutation | Breakdown hazard scales with condition/hours/neglect/cold | `src/farmbench/engine/machinery.ts#breakdownHazard`, `#rollBreakdown`, `#machineryNeglectUpliftPct` |
| Scheduler/Night caller | Header breakage hazard adds load-based breakage probability | `src/farmbench/engine/machinery.ts#headerBreakageHazard`, `#isHeaderMachine` (consumed in `createMachinerySystem`) |
| Persisted state | Stone damage probability bounded by stone load | `src/farmbench/engine/soil-grading.ts#stoneDamageProbability`, `#stoneBruiseDockagePct` |
| Observation/alert | Moisture-coupled loss bounded by moisture estimate | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`, `#estimateFieldHarvestMoisturePct` |
| Recovery action | Repair quotes/delays/downtime bounded integers | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays` |
| Buyer/disposal gate | Fire cleanup 4,500c fixed; spill quote/share bounded | `src/farmbench/engine/emergency-response.ts#MACHINE_FIRE_CLEANUP_COST_CENTS`, `src/farmbench/engine/machinery.ts#machineSpillCleanupQuoteCents`, `#machineSpillSpreadShare` |
| Ledger/NAV settlement | Mycotoxin risk index bounds wet-lot spoilage grading | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#effectiveGradeForLot` |

Verdict: Holds.
Evidence class: source-verified.
