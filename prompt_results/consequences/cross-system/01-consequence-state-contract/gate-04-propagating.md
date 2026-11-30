# Gate 04 — Propagating

The cause reaches another entity only through a real persisted coupling field and a live reader.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Movement without paperwork is a reachable trigger | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` |
| Schema | Movement records carry persisted herd/premises ids | `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` |
| Registration | Sale gate is the shared authority across outlets | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Handler | Evasion fine posts through the gate path | `src/farmbench/engine/livestock-sale-gate.ts#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` |
| Engine mutation | Standstill derived from persisted movement truth | `src/farmbench/engine/livestock-reportable.ts#standstillStatus` |
| Scheduler caller | Queued orders share crew/machine capacity | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Persisted state | Lot keeps source-herd linkage for tracing | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Observation | Community chain resolves neighbour ids | `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` |
| Buyer gate | Neighbour/standing block read at sale | `src/farmbench/engine/community.ts#neighbourSaleBlock` |
| Settlement | Terms multiplier prices the propagated loss | `src/farmbench/engine/community.ts#communityTermsMultiplier` |

Verdict: Pass. Evidence class: source-verified.
