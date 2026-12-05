# 06 — Live wiring (prompt §3.6)

Question: is the input-market quote path actually called during the season,
not just an exported helper? **Evidence: source-verified.**

Season-long caller map (grep `src/`, production callers only):

| Path | Caller chain | Macro applied? |
|---|---|---|
| Input order | `tools/registry/inputs.ts:395#order_input` → `engine/input-market.ts:753#placeInputOrder` | Yes (commodity only) |
| Input quote | `tools/registry/markets.ts:1699#get_input_market` → `tools/registry/market-input-quote.ts:73#inputMarketQuote` | Yes (commodity only) |
| Diesel refuel/yard | `tools/registry/machinery-logistics.ts:790#dieselQuoteCentsPerL` | Yes (commodity only) |
| TMR fuel burn pricing | `tools/registry/inputs.ts:975#dieselQuoteCentsPerL` | Yes (commodity only) |
| Observation fuel quote | `engine/observe.ts:249#dieselQuoteCentsPerL` | Yes (commodity only) |
| Work-order fuel burn cost | `engine/scheduler/index.ts:1885#postWorkOrderCosts` uses `DIESEL_PRICE_CENTS_PER_L × fuelMultiplier` | **No** — no catalog base, no macro, status-only shock filter |

Night/season wiring: the reference corn close is stepped every evening by
`createMarketSystem` (`engine/market-system.ts:339`) inside the standard tick
(`engine/systems.ts:196`); orders can be placed M/A/E (`inputs.ts:161`), so
the move the agent pays is always the last completed evening close (03).
Delivery lands next morning (`deliverDueInputOrders`, `market-system.ts:853`),
so the coupled price is locked at order time in prepaid cash — a corn move
after ordering does not re-price the pending lot.

**Works.** Not an exported-helper-only mechanic: three independent live
consumers (order, quote, diesel) share the same derivation, and the quote
and order handlers compute `commodityMovePct` identically from state
(`markets.ts:1694` vs `input-market.ts:749`).

**Gaps.** (a) Scheduler burn costing is a fourth, divergent fuel-price
authority (F-06-5 Low). (b) The API-manifest/public exports list the helpers
(`src/farmbench/public/engine.ts`), but public-API reachability is not
needed for the season verdict — tool paths above are sufficient.
