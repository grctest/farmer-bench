# Gate 08 — Valued and refused correctly

Every outlet consumes one sale gate and one food-safety hold; no premium relabel or weaker outlet.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | One gate across livestock outlets | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Schema | Single gate-code set | `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` |
| Registration | Food-safety block shared | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Handler | Shared-outlet block, every outlet | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` |
| Engine mutation | Lot block checked at sale | `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock` |
| Scheduler caller | Donation reads same block | `src/farmbench/engine/community.ts#resolveDonationLot` |
| Persisted state | Unsound grades refused | `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` |
| Observation | Apiary hold blocks honey sale | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Buyer gate | Processor acceptance reads truth | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| Settlement | Meat grade settles value | `src/farmbench/engine/livestock-processing.ts#meatChickenGrade` |

Verdict: Pass. Evidence class: source-verified.
