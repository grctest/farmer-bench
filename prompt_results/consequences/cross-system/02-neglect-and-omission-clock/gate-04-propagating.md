# Gate 04 — Propagating

Neglect reaches cohorts, lots, shared equipment, fields, buyers, and liabilities through real coupling paths.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Sick cohort handled through herd tick | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Schema | Tank tick carries temperature and grade | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` |
| Registration | Pen-exposed cohorts gated per herd | `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` |
| Handler | Shared capacity pools crew/machine slots | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Engine mutation | Fatigue multiplier reduces capacity | `src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier` |
| Scheduler caller | Slip and injury risk rise with overload | `src/farmbench/engine/scheduler/capacity.ts#capacitySlipRisk` |
| Persisted state | Owner fatigue and disability persist | `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing` |
| Observation | Herd projection exposes cohort pressure | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Buyer gate | Withdrawal block follows milk/meat lots | `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Settlement | Uncovered obligations post to liabilities | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |

Verdict: Pass. Evidence class: source-verified.
