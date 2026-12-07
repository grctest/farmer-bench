# Stages 3–4: Ordering/quote/lead/deposit and inventory/delivery/lot creation

## Stage 3: Ordering, quote, lead time and deposit

### Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Order tool | `order_input` (inputs domain) | `tools/registry/inputs.ts:158` | source-verified |
| Place order handler | Validates qty, supplier category, refuge, stock, shocks, macro, discount, cash | `engine/input-market.ts:595-1022` | source-verified |
| Supplier quote | `supplierQuotedUnitPriceCents`, `macroAdjustedUnitPriceCents`, `bulkDiscountCents` | `input-market.ts:751-811` | source-verified |
| Deposit | `SEED_ORDER_DEPOSIT_PCT = 0.1`; `seedOrderDepositCents` only when category `seed` | `input-market.ts:311-321, 1008-1010` | source-verified |
| Deposit debited once | Whole order cost posted `prepaid_expenses` dr / `cash` cr once | `input-market.ts:920-932` | source-verified |
| Lead time | `next_morning`=1, `weekly_slot`=7, else 3; rolls year boundary | `input-market.ts:654-659, 897-905` | source-verified |
| ETA | `inputDeliveryEtaTick` | `input-market.ts:1026-1041` | source-verified |
| Delivery | `deliverDueInputOrders` at Morning only | `input-market.ts:1048-1133` | source-verified |
| Stock caps | `INPUT_STOCK_CAPS`, `inputAvailability`, shock rationing, seeded strike | `input-market.ts:675-750` | source-verified |

The price is entirely source-derived: catalog base → strike/price-shock draws on the markets stream → supply-shock multiplier → macro commodity coupling → supplier standing multiplier → bulk tier. No caller price enters. Deposit is the non-refundable share *inside* the prepaid total, and the full order cost is posted once at order time.

**Stage 3 verdict: Fully functional** (for `seed-*` SKUs). Caveat: the deposit readout is reported for any `category: seed` product including `plug-*`, but cancellation economics differ (see stage 4).

## Stage 4: Inventory, delivery and lot creation

### Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Lot minting | `mintOrderedSeedLot` keyed by `L-PO-…`, germination/vigor/purity/storage/age | `input-market.ts:538-592, 850-876` | source-verified |
| Lot on delivery | Inventory lot carries `productId`, `quantity`, `unit`, `valueCents`, `seedLot`, `specialtyIdentity` | `input-market.ts:1097-1112` | source-verified |
| Cash reconciliation | Prepaid dr at order, prepaid cr / inventory dr at delivery | `input-market.ts:920-932, 1076-1092` | source-verified |
| In-transit exposure | `inputOrdersInTransitCents` | `input-market.ts:1140-1144` | source-verified |
| Cancel rollback | `cancelInputOrder`: refund less seed restock fee, remove schedule, notice | `input-market.ts:395-510` | source-verified |
| Cancel seed detection | `seedOrder = isSeedProductId(order.productId)` | `input-market.ts:419-421` | source-verified |
| Duplicate-lot guard | Throws if `inventoryLotId` already exists | `input-market.ts:1071-1075` | source-verified |

Delivery mints exactly one uniquely-identified lot and moves cash from prepaid to inventory once. Cancellation refunds from prepaid and never mints inventory.

For a `plug-*` order the lot is still minted (minting keys on `category === 'seed'`), but `isSeedProductId('plug-…')` is false, so cancellation refunds in full with **no** restocking fee and the deposit is not treated as forfeit. This is an economic inconsistency between two SKUs of the same category, not a money mint.

**Stage 4 verdict: Fully functional** for `seed-*`; **Partially functional** for `plug-*` (lot created, cancellation economics wrong).
