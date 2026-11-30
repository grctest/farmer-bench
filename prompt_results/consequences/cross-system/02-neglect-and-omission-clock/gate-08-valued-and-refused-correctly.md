# Gate 08 — Valued and refused correctly

Degraded milk, carcass, grain, or machine value is consumed identically at spot, elevator, direct, processing, and donation outlets.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | One sale gate across livestock outlets | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Schema | Single published gate-code set | `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` |
| Registration | Food-safety block across outlets | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Handler | Shared-outlet block covers gifts/feed | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` |
| Engine mutation | Milk grade from persisted inputs | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Scheduler caller | Donation path reads the same block | `src/farmbench/engine/community.ts#resolveDonationLot` |
| Persisted state | Unsound grades refused everywhere traced | `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` |
| Observation | Refusal names enabling tool | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Buyer gate | Processor acceptance reads same truth | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| Settlement | MISSING — per-outlet proof for salvage/collateral | MISSING — salvage/collateral gate reader |

Verdict: Partial. Core and donation paths share gates; salvage and collateral need per-path proof. Evidence class: source-verified.
