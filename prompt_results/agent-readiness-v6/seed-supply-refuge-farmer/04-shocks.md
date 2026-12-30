# 04 — Shocks

Stage verdict: **Not functional for seed SKUs** (source-verified).

The shock machinery exists, is wired into the standard system set, reaches quotes and orders for categories that have shock definitions, and re-validates pending orders. But the seed category has **no** shock definition, the only seed supplier (`coop_standard`) has `strike_exposure: null` and `price_shock_events: null`, and no second supplier offers `seed`. So every supplier-shock, strike, rationing, substitute and alternate-supplier route is dead for the seed-supply persona (SSR-01).

## Complete trace

| Field | Value | Evidence class |
|---|---|---|
| System assembly | `catalogSystemOptions` (`systems.ts:85-120`): `shocksEnabled = true`; when `catalog.supplyShocks` exists it returns `createSupplyShockSystem({definitions, products})` (`supply-shocks.ts:352`); `createStandardSystems` appends it at the supplyShocks slot (`systems.ts:292-294`) | source-verified |
| Tick caller | `runTick` (`tick.ts:73-99`) runs systems in `CANONICAL_SYSTEM_ORDER` (`:24-41`) with `supplyShocks` after `markets`; `advanceSupplyShocks` (`supply-shocks.ts:279`) rolls annual shocks on `lastUpdateYearIndex` change, expires old records (`expireSupplyShocks` `:99`), and calls `revalidateSupplyShockExposure` (`:392`) | source-verified |
| Catalog authority | `src/farmbench/catalog/data/supply-shocks/shocks.json`: 6 shocks — `fuel` (0.05), `fertilizer` (0.08), `parts` (0.10), `grid` (0.04), `bridge` (0.03), `broadband` (0.04). **No `seed` category and no affected category that maps to `seed`.** | source-verified |
| Supplier policy | `src/farmbench/catalog/data/products/…json` `supplier_policies`: only `coop_standard` lists `seed`; its `strike_exposure` and `price_shock_events` are `null`. Only `feed_mill` has `strike_exposure: true`; only `fuel_terminal` has `price_shock_events: true` | source-verified |
| Quote read | `inputMarketQuote` (`market-input-quote.ts:65`) applies `supplyShockPriceMultiplier`/`supplyShockRationingPct`/`supplyShockSubstitutes` for `product.category`; for seed: ratio 100, multiplier 1, substitutes [], `strikeExpected=false`, `priceShockApplied=false` | source-verified |
| Order read | `placeInputOrder` (`input-market.ts:595`) applies the same shock functions (`:733-752`); seeded strike draw only if `supplier.strike_exposure === true` and `options.seed` given (`:706-724`); seeded price shock only if `supplier.price_shock_events === true` (`:777-793`) | source-verified |
| Rationing helper | `supplyShockRationingPct` (`supply-shocks.ts:143`) takes the tightest `rationingPct` for the category; `rationedSupplyQuantity` (`:202`) recovers 50% when substitutes exist; `activeRationingShock` (`:161`) finds a real (<100%) rationing shock | source-verified |
| Pending-order revision | `revalidateSupplyShockExposure` (`supply-shocks.ts:392-1xx`) reduces pending `input_delivery`/`fuel_delivery` quantities and refunds the cut, or delays bridge/transport rows (called from `advanceSupplyShocks` only when a shock starts) | source-verified |
| Revised ETA | `order_input` handler (`inputs.ts:434-470`) adds `INPUT_ETA_REVISED` notice when the result is `OK|PARTIAL_FILL` and `rationingPct<100` or `fulfilled<requested`; names the shock id via `activeRationingShock` | source-verified |
| Persisted state + invariants | `state.supplyShocks.records` validated by `assertSupplyShocks` (`invariants-advanced-systems.ts:323,1185`) | source-verified |
| Observation | `get_input_market` returns `activeShocks` and per-quote `shockIds`, `rationingPct`, `substitutes`, `strikeExpected`, `priceShockApplied` | source-verified |

### Seed-path reachability (single source)

- Shock category → seed: none. `supplyShockRationingPct(active, 'seed')` = 100; `supplyShockPriceMultiplier(active,'seed')` = 1.
- Supplier strike → seed: `coop_standard.strike_exposure` is `null`, so the `strikeDraw` block is skipped.
- Supplier price shock → seed: `coop_standard.price_shock_events` is `null`, so the shock block is skipped.
- Alternate supplier → seed: every other supplier's `product_categories` excludes `seed`; `placeInputOrder` returns `VALIDATION_ERROR` "supplier does not offer this product category".
- Substitute → seed: `substitutes` is empty for every shock.
- Net: a normal 365-day seed run never experiences a supplier shock, strike, rationing, substitute or alternate-supplier reroute.

All of the above: source-verified.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | Pass — system and quote/order functions exist | source-verified |
| Reachable | **Fail** — seed category has no shock and its supplier policy disables both per-order draws | source-verified |
| Executed | **Fail** for seed; Pass for fuel/fertilizer/parts | source-verified |
| Effective | **Fail** for seed | source-verified |
| Observable/recoverable | Partial — the readout correctly reports no shock; retry is not a recovery path | source-verified |
| Settled/durable | Pass — shock records persist, expire and revalidate for affected categories | source-verified |
| Repeatable/economical | Fail for the persona — "surviving supplier shocks and strikes" is not an available edge | source-verified |

## Findings in this stage

- **SSR-01 (High):** Add a `seed` supply-shock definition (or include `seed` in an affected-category list with a real substitute), set `strike_exposure: true` and/or `price_shock_events: true` on `coop_standard`, and publish at least one alternative seed supplier so an agent can actually reroute.
- **SSR-08 (Medium):** The seeded strike/price-shock draw key is `supplier_strike:<yearIndex>:<supplierId>` (and `supplier_price_shock:…`) keyed by day/supplier, not order id (`input-market.ts:706,777`; mirrored in `market-input-quote.ts:83,107`). All retries on a struck day repeat the same outcome; retry without duplicate orders only succeeds on a later day.
- **SSR-14 (Low):** `supplyShockSubstitutes` recovers 50% of the shortfall via `rationedSupplyQuantity` (`supply-shocks.ts:202`) but the order path does not identify or price the substitute — it simply increases the fillable quantity, so a substitute is an abstract fraction rather than an alternate purchase route.

No runtime probe was executed for this stage.
