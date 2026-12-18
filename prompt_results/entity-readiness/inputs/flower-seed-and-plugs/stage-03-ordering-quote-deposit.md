# Stage 3 — Ordering, quote, lead time and deposit

**Result: fully functional** for both flower seed and plug SKUs (catalog
`category: 'seed'`). Gates: **E/R/X/F/O/S/P pass.**

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| `supplierQuotedUnitPriceCents` layers index % and seeded shock % onto the catalog base; catalog base for the four flower SKUs is 8/12/45/60 cents | `engine/input-market.ts#supplierQuotedUnitPriceCents` (209–231); `catalog/data/products/seed.json` | source-verified |
| `macroAdjustedUnitPriceCents` applies index betas and floors at 1c; flower SKUs have `price_index: null`, so pass through unchanged | `input-market.ts#macroAdjustedUnitPriceCents` (118–141); seed.json `price_index: null` | source-verified |
| `bulkDiscountCents`, `SEED_ORDER_DEPOSIT_PCT = 0.1`, `seedOrderDepositCents` = max(1, round(10% of order)); `*supplierStockUnits` caller value is echoed in `ignoredArgs` and not used for availability | `input-market.ts#bulkDiscountCents` (259–267), `#SEED_ORDER_DEPOSIT_PCT` (311), `#seedOrderDepositCents` (314–321), `#placeInputOrder` (676–683) | source-verified |
| `supplierRequiresCashOnDelivery` gates C/D-rated farms for COD suppliers | `input-market.ts#supplierRequiresCashOnDelivery` (234–242); `tools/registry/inputs.ts#inputsToolEntries` (376–394) | source-verified |
| `INPUT_STOCK_CAPS` caps `seed` at 20,000,000 units; `supplierConstrainedQuantity` and `inputAvailability` apply stock/reputation rationing | `input-market.ts#INPUT_STOCK_CAPS` (274–285), `#supplierConstrainedQuantity` (186–206), `#inputAvailability` (176–183) | source-verified |
| `placeInputOrder` posts one balanced `prepaid_expenses`/`cash` entry for the full prepaid order cost; deposit is the non-refundable share forfeited on cancellation, not a second debit | `input-market.ts#placeInputOrder` (851–853, 921–933, 1009–1011) | source-verified |
| Lead time: `delivery=next_morning→1`, `weekly_slot→7`, else 3 days; `inputDeliveryEtaTick` places arrival at that morning tick; `deliverDueInputOrders` delivers on morning phase | `input-market.ts#placeInputOrder` (655–660, 881–906), `#inputDeliveryEtaTick` (1028–1043), `#deliverDueInputOrders` (1050–1135) | source-verified |
| Quote tool `get_input_market` reproduces the order-path unit price and ETA from state, no caller price | `tools/registry/market-input-quote.ts#inputMarketQuote`, `#scheduledInputEta`; `lat.md/marketing-channels.md#Input market quote derivation` | source-verified |

## Complete trace

- **Public tool/action and schema.** `order_input` (`inputsToolEntries`, order 51, `M/A/E`, `inputActionSchema('order_input')`). Accepted args: `product`/`item`, `quantity`/`qty`, optional `supplier`, `variety`, `deliveryDay`, `savedSeed`, seed-lot options and refuge acres; price/unit are never caller-supplied.
- **Registration and availability.** One registration; `availableToolsForState` applies phase/domain gates only. Provider-facing schema derives from `inputActionSchema`/`fallbackArgKeysFor`, so every handler action/alias is expressible.
- **Handler → engine mutation.** `order_input.invoke` resolves product and supplier from `context.catalog`, validates integer quantity in `placeInputOrder` (617–623), enforces supplier category match (624–634), refuge gate for `category: 'seed'` (635–654), capped stock/standing/rationing/shock (676–751), macro price (771–775), standing multiplier (800–803), bulk discount (804–812), cash sufficiency (840–849). Then it posts one ledger entry, mints the seed lot for seed-category products and schedules `input_delivery`.
- **Scheduler/Night caller.** `deliverDueInputOrders` runs on the morning tick from the tick system (doc: `lat.md/machinery-labor.md#Inputs and upkeep`, `lat.md/marketing-channels.md#Input market quote derivation`); missed mornings are caught up with a `INPUT_DELIVERY_LATE` notice.
- **Persisted state and invariants.** `state.scheduled` holds `amountCents`, `productId`, `quantity`, `unit`, `inventoryLotId`, `seedLot`, `specialtyIdentity`; `state.ledger` carries the balanced prepaid posting; `finance.cashCents` is recomputed from ledger.
- **Observation/alert.** `get_input_market` reports unit price, ETA, `inTransit`, available/cap units, shock/strike outcomes; `buildObservation.pendingInputs` lists due input deliveries (stage 8).
- **Ledger/NAV settlement.** Prepaid asset up at order; no expense until planting (stage 6). Deposit is reported in `data.depositCents` and forfeited at cancellation (stage 9).
- **Exact source symbols.** As in the evidence matrix.

## Note

Plug SKUs follow this same ordering/deposit/lead path because the gates key on
`product.category === 'seed'` (seed.json sets `category: 'seed'` for plugs).
Only the *planting* path distinguishes them — see stages 1 and 5. The
cancellation path's use of `isSeedProductId` is inconsistent for plugs (FLW-04).
