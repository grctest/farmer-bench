# Gate 04 — Propagating

Spread reaches cohorts, premises, lots, processors, neighbours, and buyers through persisted ids.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Movement record carries ids | `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` |
| Schema | Standstill derived from records | `src/farmbench/engine/livestock-reportable.ts#standstillStatus` |
| Registration | Cohort gate per exposed pen | `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` |
| Handler | One gate across outlets | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Engine mutation | Withdrawal block follows lots | `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Scheduler caller | Traceability read at sale | `src/farmbench/engine/food-safety.ts#traceabilityComplete` |
| Persisted state | Herd withdrawal flag read | `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` |
| Observation | Matching withdrawal read | `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` |
| Buyer gate | Processor acceptance reads truth | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| Settlement | MISSING — equipment-vector episode writer | MISSING — material-to-episode writer |

Verdict: Partial. Animal, lot, and premises hops verified; equipment/material transfer has no verified episode-writing caller. Evidence class: source-verified.
