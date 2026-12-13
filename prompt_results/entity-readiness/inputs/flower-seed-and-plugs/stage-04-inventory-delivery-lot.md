# Stage 4 - Inventory, delivery and lot creation

Delivery must mint a uniquely identified seed lot with quantity, crop identity and price, in-transit cash must reconcile, and a cancelled order must not mint inventory.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Unique lot id | Pass | source-verified | `inventoryLotId = L-${orderId}` from the ledger sequence (`src/farmbench/engine/input-market.ts:812-813`), minted once at `:1097-1114` |
| Quantity/unit/price persisted | Pass | source-verified | Order fields copied to the lot (`input-market.ts:1099-1111`) |
| Seed-lot metadata | Pass for seed-*, wrong for plugs | source-verified | `mintOrderedSeedLot` is called for every `category === 'seed'` order (`input-market.ts:867-895`), including `plug-*` whose unit is `cell` |
| Crop identity on the lot | Partial | source-verified | The lot stores `productId` (which embeds the crop) but no explicit `cropId`; the plant gate matches on `seed-<cropId>` (`:1371-1390`) |
| In-transit cash reconciles | Pass | source-verified | `#inputOrdersInTransitCents:1140-1144` sums scheduled `input_delivery` amounts, matching the prepaid debit |
| Cancellation rolls back without inventory | Pass | source-verified | `#cancelInputOrder:395-475` refunds cash minus a seed fee and credits `prepaid_expenses`; no lot is minted |
| Cancellation fee applies to every flower seed SKU | **Fail for plugs** | source-verified | `isSeedProductId(order.productId)` is false for `plug-*` (`:419-421`), so no seed cancellation fee is charged |

## Full trace

- **Public tool:** `order_input`, `cancel_input_order`.
- **Handler:** `src/farmbench/tools/registry/inputs.ts:165-455+`, `:509`.
- **Mutation:** inventory append at delivery (`input-market.ts:1097-1114`); scheduled removal; cash refund on cancel (`:423-452`).
- **Night caller:** `deliverDueInputOrders` (Morning).
- **Observation:** `pendingInputs`; `inputMarketObservation` (`:1570+`).
- **Ledger effect:** order `prepaid_expenses`/`cash`; delivery `inventory`/`prepaid_expenses`; cancel `cash` + `marketing`/`prepaid_expenses`.
- **Source symbols:** `mintOrderedSeedLot`, `deliverDueInputOrders`, `cancelInputOrder`, `inputOrdersInTransitCents`, `isSeedProductId`.
- **Evidence class:** source-verified.

## Analysis

Seed orders become real, uniquely identified lots and the prepaid balance reconciles to scheduled deliveries. The plug is the outlier: it is minted as if it were a seed lot (germination/vigor defaults) even though its unit is a tray cell, and its id is not recognized as seed for cancellation pricing. The lot's crop identity is implicit in the product id, which is enough for the plant gate but not for a plug.

## Stage findings

- **FLW-01 (High):** plug delivery mints a lot the planting path cannot consume.
- **FLW-04 (Low):** plug cancellation bypasses the seed fee while still minting seed-lot metadata.
