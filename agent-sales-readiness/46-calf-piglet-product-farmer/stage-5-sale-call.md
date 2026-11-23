# Stage 5 — Sale call

The agent calls `sell_product` through the public dispatcher and expects the engine-derived quote to be authoritative and any caller-supplied price to be rejected. That is verified: the dispatcher route is live, the catalog/welfare-derived quote drives the ledger, and price arguments are rejected with `INVALID_SALE`. The hidden prerequisite is that a saleable inventory lot must already exist — a live calf cannot be sold directly — and minting it is gated by a 6-day arrival standstill and sale-health checks.

## What works

- `sell_product` is registered at order 52, domain `markets`, phase `M/A/E` (`src/farmbench/tools/registry/markets.ts:1030-1039`). Its handler normalizes product aliases (`product`/`productId`/`crop`/`product_id` at `:1041-1047`), rejects crop ids with a `redirect:['sell_spot','settle_elevator']` validation error (`:1084-1105`), checks liens (`:1106-1116`), then delegates to `sellLivestockProduct(state, {...input, product}, context)` (`:1117-1123`). [[lat.md/tool-catalog#Markets and logistics]]
- **Caller price is rejected, not honoured.** `PRODUCT_PRICE_ARGS` enumerates eight price spellings (`price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`, `unitPriceCents`, `pricePerKg`, `priceCentsPerKg`) at `src/farmbench/tools/livestock/registry-livestock-sales.ts:103-113`; the guard at `:159-171` returns `INVALID_SALE {field, reason:'product price is catalog-controlled'}`. Dispatcher alias mirroring never deletes keys (`src/farmbench/tools/registry-types.ts:247-274`), so the guard always sees them. Seed-1 probe: `sell_product {product:'beef-calf',qty:1,priceCents:999999}` → `INVALID_SALE {field:'priceCents',...}`.
- **Engine quote authoritative.** `baseRevenueCents` is `product.base_price.amount_cents × qty / unitsPerPriceUnit × certification × welfare × honey × quality` (`registry-livestock-sales.ts:585-591`); the markets handler only adds a friction debit, never a caller price (`markets.ts:1126-1159`). Probe: catalog 150,000¢/head × welfare 1.05 = 157,500¢; `priceCentsPerUnit:150000` reported.
- Probe verified full success: after minting a lot, `sell_product {product:'beef-calf',qty:1}` → `OK`, `revenueCents:157500`, `bookValueCents:150000`, `frictionCents:394`, `netRevenueCents:157106`, cash `9,331,888 → 9,488,994`.

## What is broken or missing for an AI agent

- **F-05 — hidden process-before-sale prerequisite.** `sellLivestockProduct` only draws from `state.inventory` lots matching `productId` and `base_price.unit` (`registry-livestock-sales.ts:243-249,646-666`); at season start there is no `beef-calf` lot and the probe returns `INSUFFICIENT_INVENTORY {availableQuantity:0}`. The lot must first be minted by `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:794-801,905-976`), which the observation advertises under the wrong enabling tool (Stage 1).
- **F-05 — arrival standstill and sale-health gates are not surfaced.** `process_livestock` checks `arrivalStandstill` (`animal-care.ts:868-882`), `saleGateForHerd`, quarantine and withdrawal (`:859-904`). Probe: immediately after buying a calf herd, `process_livestock` → `STANDSTILL_BLOCK {daysRemaining:6, reason:'arrival 0 days ago: standstill blocks the quick sale'}`; it succeeded only after eight days of feed/water/advance. An agent without that knowledge cannot plan the sale window.
- **F-01 — the piglet call has no valid product argument.** `sell_product {product:'piglet'}` → `UNKNOWN_ID` (probe) because the catalog lookup at `:172-177` finds no row; there is no alias in `markets.ts:1041-1047` or the fallback schema that maps a piglet id to a real product.
- `sellLivestockProduct` also rejects a processor `pickupDay` in the past (`registry-livestock-sales.ts:182-192`) and restricts honey channels (`:193-232`); none of these are advertised through observation.

## How to fix

- Surface the prerequisite chain in `buildObservation` as a labelled opportunity with `enablingTool:'process_livestock'` followed by `enablingTool:'sell_product'`, including the current lot quantity and the standstill days remaining for each herd (Stage 1 fix).
- Add a `sell_product` preview (`dry_run` is limited to machinery/labor/markets/finance per [[lat.md/tool-domains#Dry run]]; markets is included) that reports the engine quote and any caller-price rejection before the agent commits a round.
- Add a `piglet` alias/product (Stage 2 fix) plus a catalog-driven product-resolution helper so `sell_product` can accept young-stock ids without an out-of-band catalog read.

## Evidence

Source-verified: `markets.ts:1030-1039,1041-1047,1084-1123,1126-1159`; `registry-livestock-sales.ts:103-113,159-177,182-192,243-249,585-591,646-666`; `registry-types.ts:247-274`; `animal-care.ts:794-801,859-904,905-976`. Seed-1 probe: caller price → `INVALID_SALE`; piglet → `UNKNOWN_ID`; fresh calf → `INSUFFICIENT_INVENTORY`; immediate process → `STANDSTILL_BLOCK (6 days)`; after 8 days → `process OK`, `sell OK`, `revenueCents:157500`, `netRevenueCents:157106`. See folder README.
