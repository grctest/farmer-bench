# Stage 4 - Shocks

Trace supplier price shocks, strikes, rationing, alternate-supplier or substitute behavior, revised ETAs, and retry without duplicate orders.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Enabled | `src/farmbench/engine/systems.ts#catalogSystemOptions` now enables supply shocks for every run (`systems.ts:88-112`, `shocksEnabled = true`); the catalog supplies the shock definitions. | source-verified |
| Executed | `src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem`, `#supplyShockPriceMultiplier`, `#rationedSupplyQuantity`, `#activeRationingShock` are consumed by `placeInputOrder` (`input-market.ts:726-760`) and the quote (`market-input-quote.ts:120-180`). | source-verified |
| Seeded supplier events | `SUPPLIER_PRICE_SHOCK_PROBABILITY` 0.2, `SUPPLIER_PRICE_SHOCK_PCT` 25, `SUPPLIER_STRIKE_PROBABILITY` 0.15 (`input-market.ts:86-92`), drawn on the `markets` stream keyed by year/day/supplier (`:714-720`, `:787-800`), so the same supplier/day draws once and the quote previews it (`market-input-quote.ts:100-140`). | source-verified |
| Alternate supplier / substitute | The caller may name any supplier that carries the category (`input-market.ts:620-632`); shock substitutes are published by `rationedSupplyQuantity` and appear in the quote (`market-input-quote.ts:160-180`). | source-verified |
| Revised ETA | A short fill appends `INPUT_ETA_REVISED` with the shock id (`inputs.ts:430-470`); `deliverDueInputOrders` catches up orders missed by a skipped Morning with a late notice (`input-market.ts:1100-1120`). | source-verified |
| Retry without duplicates | A failed order returns before any scheduling or ledger posting (strike/stock-out paths `:714-760`); a successful order schedules exactly one `PO-*` row, and delivery throws rather than duplicating a lot id (`:1048-1080`). | source-verified |
| Observable | Quote shows `strikeExpected`, `priceShockApplied`, `rationingPct`, `substitutes`, `shockIds` (`market-input-quote.ts:195-228`). | source-verified |

## Trace

- Shock active -> category rationing and price multiplier -> order available quantity and quote; substitutes offered.
- Strike draw below 0.15 for an exposed supplier -> order refused `STOCK_OUT` with `strike: true`; no cash moves; retry on another supplier or day.
- Price shock draw -> +25% unit price through `supplierQuotedUnitPriceCents`; the quote previews it with the same key.
