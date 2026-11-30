# Gate 08 — Valued and refused correctly

Every sale, processing, donation, and collateral outlet consumes the same propagated truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | One livestock gate, all outlets | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Schema | Single gate-code set | `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` |
| Registration | Food-safety block shared | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Handler | Shared-outlet block for gifts/feed | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` |
| Engine mutation | Donation reads same block | `src/farmbench/engine/community.ts#resolveDonationLot` |
| Scheduler caller | Neighbour block at sale | `src/farmbench/engine/community.ts#neighbourSaleBlock` |
| Persisted state | Bushel-only block stops relabel | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` |
| Observation | Processor acceptance reads truth | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| Buyer gate | Standing delta prices drift loss | `src/farmbench/engine/direct-channels.ts#directStandingDelta` |
| Settlement | MISSING — feed-diversion/salvage parity | MISSING — feed/salvage gate reader |

Verdict: Partial. Traced outlets share gates; feed diversion, salvage, insurance, and collateral need per-path proof. Evidence class: source-verified.
