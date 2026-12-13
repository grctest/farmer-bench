# Stage 7 - Sale

Question: do milk, live cattle, auction, processor delivery and `send_to_processing` share the same gates and post cash or receivables once with correct head/weight/unit conversions?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Milk/product sale | `sell_product` | `sellLivestockProduct` | `src/farmbench/tools/registry/markets.ts:900`; `registry-livestock-sales.ts:477-1360` |
| Milk hold / standstill | sale gate | `milkHoldStatus`, `livestockSaleGate` | `registry-livestock-sales.ts:396-440`; `src/farmbench/engine/livestock-sale-gate.ts:476` |
| Milk tank/spoilage/dump | sale | `tankDumpShare`, `milkSpoilageShare` | `registry-livestock-sales.ts:1259-1300` |
| Component/SCC price | sale | `milkComponentPricing` | `registry-livestock-sales.ts:1207-1235`; `dairy-operations.ts:1430-1472` |
| Live sale/auction/processor | `manage_livestock` + depth | `manageLivestockDepth` auction/processor actions | `src/farmbench/tools/livestock/registry-livestock-depth.ts:268-420` |
| Processing mint | `process_livestock` | meat/cull lots | `src/farmbench/tools/registry/animal-care.ts:1136-1200` |
| Processor receivable | `send_to_processing` | booked receivable on pickup day | `src/farmbench/tools/registry/markets.ts:1390-1500` |
| Shared gate | `livestockSaleGate` | withdrawal, standstill, quarantine, certificate | `src/farmbench/engine/livestock-sale-gate.ts:100-200`, `:476` |
| Traceability/residue | sale | `livestockResidueTest`, lot lineage | `livestock-sale-gate.ts:191-260`; `registry-livestock-sales.ts:770-800` |
| One posting | `sellSpotLot`/ledger | lot decrement + balanced post | `src/farmbench/engine/markets.ts:826-870`; `ledger.ts:147` |

## What works

- Milk sale is gated by the milk hold and the shared livestock sale gate, priced from persisted components/SCC, adjusted for tank dump share and spoilage, and refused on a positive antibiotic screen.
- Live sale, auction and processor delivery route through the depth handler; processing and `send_to_processing` are distinct outlets (product mint vs receivable).
- Residue testing requires complete lot lineage before a draw.
- Settlement posts once per lot decrement through the ledger.

## What is broken or missing

- **No lien gate on milk/product sale** (cross-audit F-71-03): a pledged milk lot can be sold without a release. The cow lens shares this with the poultry lens because `sellLivestockProduct` never calls `lienSaleStatusForLot`.
- **Auction and processor-delivery details (fees, reserves, capacity) were verified only as registered** (`registry-livestock-depth.ts:268-420`), not at settlement.
- **Milk sale temperature is the herd tank**; if the tank warms after the lot is booked, the sale uses the current tank value, not the value at collection (single temperature authority but not time-stamped).
- **`send_to_processing` and `process_livestock` payouts were not traced to the ledger**, so one-time cash/receivable posting is source-verified only at the shared `sellSpotLot` level.

## Verdict for this stage

Partially functional: the milk path is well-gated and priced from state, but the lien gate is missing on product sales and the auction/processor paths were not traced to settlement.

## Fixes

1. Call `lienSaleStatusForLot` in `sellLivestockProduct` (F-71-03).
2. Persist the milk lot's tank temperature at collection and use it at sale.
3. Add settlement tests for auction and processor delivery.

## Regression scenarios

- Positive: 1,000 lb of milk sells at the component-adjusted quote, posts once, and the lot is decremented.
- Negative: milk under a hold or from a herd in standstill is refused; a caller price/grade cannot change the quote.
