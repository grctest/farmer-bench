# Stage 4 — Bulk inputs

## Stage verdict: Partially functional

`order_input` for fertilizer/chemicals enforces quantity aliases, supplier bulk discounts, stock caps, delivery scheduling and prepaid settlement; supplier bulk-tier coverage is incomplete.

## Scope

Trace `order_input` for fertilizer and chemicals: quantity aliases, supplier bulk discounts, stock caps, partial fills, delivery scheduling and prepaid/inventory settlement.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `order_input` inputs `*` (inputs.ts:33) | source-verified |
| Provider schema/fallback/aliases | `product`/`item` via `product_id`, `quantity`/`qty`, `supplier`, `deliveryDay` | source-verified |
| Dispatcher validation | safe-integer quantity and supplier category check | source-verified |
| Handler | builds supplier/product from catalog, passes `supplierStockUnits` caller key (inputs.ts:269-290) | source-verified |
| Engine | `bulkDiscountCents` (input-market.ts:227-235), supplier `bulk_discounts` tiers, `INPUT_STOCK_CAPS` (242-253), `placeInputOrder` tier selection (561-563) | source-verified |
| Scheduler/Night caller | `deliverDueInputOrders` (input-market.ts:906) mints lots once per due item | source-verified |
| Persisted state/invariants | scheduled delivery with `amountCents`, lot value and quantity checked by invariants | source-verified |
| Observation | `inputOrdersInTransitCents`, `scheduledInputOrders` | source-verified |
| Ledger/NAV/scoring | prepaid total posted at order; lot value on delivery | source-verified |

## Positive path

A coop fertilizer order above a tier threshold receives the published bulk discount, is capped by `INPUT_STOCK_CAPS`, and is delivered as a graded lot on the due day.

## Negative/guard path

Non-coop suppliers currently return no bulk discount; caller stock can deflate the fill; insufficient cash rejects the order.

## Findings

- **IB-03 (Medium):** `src/farmbench/catalog/data/products/manifest.json` grants `bulk_discounts` only to `coop_standard`; `chemical_dealer` and `fuel_terminal` have none, so bulk arbitrage is unavailable for those channels. Fix: add published tiers to those supplier policies (catalog data change requires golden/reference review).
- **IB-04 (Medium here):** `placeInputOrder` calls `macroAdjustedUnitPriceCents` without `energyMovePct`, leaving chemical/fertilizer energy betas unused. Fix at `src/farmbench/engine/input-market.ts#placeInputOrder` (line 652).

Source label: source-verified except catalog JSON (**committed-artifact**). No runtime probe was run.
