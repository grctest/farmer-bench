# Gate 04 — Propagating

Real paths reach the tractor, fields, lots, storage, herd, workers, contractors, and shared capacity; spill-to-soil/water and combustion-to-structure liability have no dedicated seam.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Shared machine/crew binding couples implements to tractor and field ops | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Registration/availability predicate | Working-machine resolution spans power unit and implement | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Handler | Field-operation completion writes field, forage, and feed effects together | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Engine mutation | Cover termination ends intercrop; failure leaves weed/legacy state | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Scheduler/Night caller | Missed cut consumes crew slots; herd cover days fall and force feed buys | `src/farmbench/engine/forage.ts#forageCoverDays`, `src/farmbench/engine/forage.ts#availableForageKg` |
| Persisted state | Storage occupancy, lot grade, pasture acres, and rotation credit persist | `src/farmbench/engine/forage-constants.ts#isForageStorageId`, `src/farmbench/engine/forage.ts#setPastureAcres`, `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor` |
| Observation/alert | Feed-cover and storage alerts surface herd and capacity coupling | `src/farmbench/engine/forage.ts#forageAlerts` |
| Recovery action | Feed supplement, storage move, and repair reroute the cascade at cost | `src/farmbench/engine/forage.ts#testForageLot`, `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Feed and buyer refusal read the same contaminated-lot truth | `src/farmbench/engine/forage.ts#forageLotSaleBlockReason` |
| Ledger/NAV settlement | MISSING — fuel/hydraulic spill containment, cleanup cost, and soil/water spread | MISSING — fuel burn is priced but spill is not; see F-07-01 |

Verdict: Partially functional

Evidence class: source-verified
