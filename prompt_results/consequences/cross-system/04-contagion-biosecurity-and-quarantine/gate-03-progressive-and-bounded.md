# Gate 03 — Progressive and bounded

Pressure, mortality, withdrawal, and quarantine progress under published clamps; no instant reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Repeated exposure re-enters tick | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Schema | Withdrawal ticks counted down | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Registration | Sale-allowed check reads ticks | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` |
| Handler | Mortality settles integer loss once | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Engine mutation | Cohort gate rolls up pen pressure | `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` |
| Scheduler caller | Dead-stock clock bounded | `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` |
| Persisted state | Antibiotic screen persists | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation | Withdrawal countdown disclosed | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Buyer gate | Residue test gates re-entry | `src/farmbench/engine/food-safety.ts#residueTestOutcome` |
| Settlement | Residue fine published | `src/farmbench/engine/food-safety.ts#RESIDUE_TEST_FINE_CENTS` |

Verdict: Pass. Evidence class: source-verified.
