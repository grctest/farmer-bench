# Gate 03 — Progressive and bounded

Repeated exposure compounds loss under published clamps; no unbounded snowball or instant reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Repeated exposure re-enters Night fold | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Schema | Void factor caps planting loss | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` |
| Registration | Breakdown hazard bounded by hours | `src/farmbench/engine/machinery.ts#breakdownHazard` |
| Handler | Spoilage bounded by loss function | `src/farmbench/engine/drying.ts#wetBinSpoilageBu` |
| Engine mutation | Mycotoxin risk indexed, not open-ended | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Scheduler caller | Pause past cap cancels work | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Weed pressure advances with carry | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Observation | Degradation disclosed per hop | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Buyer gate | Standing-priced terms bounded | `src/farmbench/engine/community.ts#communityTermsMultiplier` |
| Settlement | Night accrual capped per tick | `src/farmbench/engine/waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS` |

Verdict: Pass. Evidence class: source-verified.
