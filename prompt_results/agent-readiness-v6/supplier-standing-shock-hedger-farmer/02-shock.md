# Stage 2 — Shock

Gate: `rationedSupplyQuantity` caps delivered amount and `supplyShockPriceMultiplier`
prices it from active shock state, not caller quantity. Verdict: **PARTIAL**
(order-side live; quote-side caps/prices diverge — SUP-01).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | `get_input_market` (`tools/registry/markets.ts:1677`, phase `*`) publishes per-product `available, rationingPct, substitutes, priceMultiplier, shockIds, activeShocks`; `order_input` returns `rationingPct, fulfilledQuantity, priceMultiplier` |
| Registration / availability | Registry-visible; quote handler takes no args, derives from catalog + `activeSupplyShocks(state.supplyShocks.records, clock)` (`markets.ts:1686`) |
| Handler | Quote: `inputMarketQuote` (`market-input-quote.ts:54`). Order: `placeInputOrder` (`input-market.ts:710`) |
| Engine mutation | Quote: `fill = supplierOrderFill({quantity: capUnits})` (`:82`, 100% of `INPUT_STOCK_CAPS`), then `rationedSupplyQuantity` → `available`. Order: `stocked = min(qty, inputAvailability(orderStock, qty, score/100))` (`input-market.ts:673`, persisted stock clamped to cap), then rationed (`:717`), price = base × shock × macro × standing-fee, ± seeded strike/price-shock draws (`:689,:762`) |
| Scheduler / Night caller | Shock lifecycle: `advanceSupplyShocks` via `createSupplyShockSystem` tick (`systems.ts:100`, `shocksEnabled=true`) **and** `createMarketSystem` (`market-system.ts:315`); delivery mornings via `deliverDueInputOrders` (`market-system.ts:853`) |
| Persisted state / invariants | `supplyShocks.records` (status active/expired, expiry dates), `lastUpdateYearIndex` guard vs double-roll; invariants `assertSupplyShocks` |
| Observation | `SUPPLY_SHOCK_STARTED/EXPIRED` notices (`supply-shocks.ts:594`); `INPUT_ETA_REVISED` on short fill (`inputs.ts:440`); quote `shockIds` |
| Ledger / NAV | One prepaid posting of `costCents` for the *fulfilled* quantity; shortfall is `PARTIAL_FILL`, not charged |
| Exact symbols | `rationedSupplyQuantity` (`supply-shocks.ts:180`), `supplyShockPriceMultiplier` (`:109`), `supplyShockRationingPct` (`:131`), `activeSupplyShocks` (`:85`) |

**Reality:** at neutral standing (50) the order fills `0.8+0.2*0.5 = 0.9` of
min(persisted stock, requested) before rationing, while the quote advertises the full
category cap × rationing. Price likewise diverges (standing fee + seeded draws absent
from the quote). SUP-01.
