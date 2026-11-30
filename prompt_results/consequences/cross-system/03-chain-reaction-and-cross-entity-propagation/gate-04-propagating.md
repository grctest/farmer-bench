# Gate 04 — Propagating

Each hop has a persisted carrier and a live reader at the target entity.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Arrival standstill stamps movement | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` |
| Schema | Evasion derived from persisted herd | `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` |
| Registration | Standstill read by gate | `src/farmbench/engine/livestock-reportable.ts#standstillStatus` |
| Handler | One gate across outlets | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Engine mutation | Bin spoilage reads same lot hours | `src/farmbench/engine/drying.ts#wetBinSpoilageBu` |
| Scheduler caller | Shared capacity transmits machine loss | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Persisted state | Burst gate read by irrigation check | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` |
| Observation | Drift risk resolves neighbour ids | `src/farmbench/engine/community.ts#driftComplaintRisk` |
| Buyer gate | Standing delta priced at sale | `src/farmbench/engine/direct-channels.ts#directStandingDelta` |
| Settlement | Loss absorbed once in NAV | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass. Evidence class: source-verified.
