# Stage 4 — Shocks (supplier price shocks, strikes, rationing, reroute, revised ETAs)

**Run context:** source-only re-audit; seed/rulesetId/opening scenario = N/A (no run), horizon = 365 days. Runtime behavior **not re-probed**. All claims **source-verified** unless labelled otherwise.

**Stage verdict: Not functional for seed.** The shock machinery is real and is correctly wired into standard runs (M-64-1 resolved), but none of it reaches a seed order: `shocks.json` defines no seed shock, and the seed supplier `coop_standard` has neither `strike_exposure` nor `price_shock_events` set. The only seed-order disturbance is the 0.9 standing fill, which the ETA notice mislabels as rationing. The persona's advertised edge — surviving supplier shocks and strikes — has no live seed-domain path. See SS-05 and SS-08.

## Evidence matrix

| Claim | Class | Source evidence | Gate |
|---|---|---|---|
| Supply-shock system is created for standard runs | source-verified | `systems.ts#catalogSystemOptions` (`:75-113`, `shocksEnabled = true`, creates `createSupplyShockSystem`), called by `dispatcher.ts:437` and `facade.ts:305`; `createStandardSystems` pushes it when present (`:198-200`); `standardSystemNames` lists `supplyShocks` (`:145`) | Executed — **M-64-1 resolved** |
| Shock multipliers, rationing, substitutes and expiry helpers exist | source-verified | `supply-shocks.ts#supplyShockPriceMultiplier` (`:113-124`, floored at 1), `#supplyShockRationingPct` (`:143-155`, tightest cap), `#rationedSupplyQuantity` (`:202-235`, 50% substitute recovery), `#activeRationingShock` (`:161-172`), `#expireSupplyShocks` (`:99-108`) | Executed (generic) |
| Pending deliveries are revalidated when a shock starts | source-verified | `supply-shocks.ts#revalidateSupplyShockExposure` (`:392-`): reduces/refunds rationed `input_delivery` rows and pushes transport/bridge deliveries to a re-route date; called from `advanceSupplyShocks` on started/expired (`:338-345`) | Effective (generic) |
| **Gap:** no catalog shock affects seed | source-verified | `catalog/data/supply-shocks/shocks.json` — six shocks: fuel, fertilizer (also soil_amendment), parts, grid (utility), bridge, broadband. None has `category: 'seed'` or `affected_product_categories` containing `seed` | **Fails** — SS-05 |
| **Gap:** seed supplier has no strike/price-shock flags | source-verified | `catalog/data/products/manifest.json` — `coop_standard` (the supplier of all 19 seed products, `seed.json`) has `strike_exposure: null`, `price_shock_events: null`; only `feed_mill` has strike exposure and `fuel_terminal` price-shock events | **Fails** — SS-05 |
| Seeded draws exist but are gated on those null flags | source-verified | `placeInputOrder:707-727` (`supplier.strike_exposure === true`), `:780-797` (`supplier.price_shock_events === true`); quote mirrors at `market-input-quote.ts:96-129` (`strikeExpected`, `priceShockApplied`) | Dead for seed |
| No seed price index, so macro coupling cannot move a seed quote | source-verified | all `seed.json` products have `price_index: null`; `macroAdjustedUnitPriceCents` returns base unchanged for null index (`input-market.ts:128`), `macroCouplingReadout` returns null terms (`:75-81`) | Effective (no movement) |
| Revised-ETA notice exists and is reachable | source-verified | `registry/inputs.ts#invoke` (`:429-470`) appends `INPUT_ETA_REVISED` when `shortFill` (rationingPct<100 or fulfilled<requested); names the shock via `activeRationingShock` (`:444-449`) | Executed |
| **Gap:** the notice fires on neutral standing fill and says "rationed" | source-verified | default standing factor 0.9 → `fulfilledQuantity < requestedQuantity` (`input-market.ts:691-694, 977`), so `shortFill` is true; `activeRationingShock` returns undefined for seed (no seed shock) → message `Order rationed; revised delivery ETA tick ...` with no shock name — SS-08 | Materially misleading |
| Quote surfaces shock/strike fields but they are inert for seed | source-verified | `inputMarketQuote` returns `shockIds`, `priceMultiplier`, `rationingPct`, `substitutes`, `strikeExpected`, `priceShockApplied` (`market-input-quote.ts:191-221`) | Observable |
| Alternate supplier / reroute exists generically | source-verified | `supply-shocks.ts#supplyShockSubstitutes` (`:175-189`), `rationedSupplyQuantity` substitute recovery (`:222-233`), `revalidateSupplyShockExposure` delayed scheduled rows; catalog `shocks.json` lists `manure`, `generator`, `alternate_route` substitutes | Executed (none for seed) |

## Complete trace

- **Public tool/action + exact schema.** `get_input_market` (stage 1) publishes `activeShocks`, per-product `shockIds`, `priceMultiplier`, `rationingPct`, `substitutes`, `strikeExpected`, `priceShockApplied`, `available`, `etaTick`. `order_input` returns `priceShockApplied`, `priceMultiplier`, `rationingPct`, `substituteUsed`, `fulfilledQuantity`, `requestedQuantity` and the `INPUT_ETA_REVISED` notice. `get_notices` exposes notices; `get_events`/`get_programs` are not needed for the seed path.
- **Registration/availability.** Shock system is not a tool; it is a `TickSystem` assembled by `catalogSystemOptions` and `createStandardSystems` and stepped in the standard tick order (`standardSystemNames`, `systems.ts:130-149`). No tool availability gate hides it.
- **Handler.** Dispatcher/facade pass `catalogSystemOptions(catalog, ...)` into `createStandardSystems` (`dispatcher.ts:437`, `facade.ts:305`). `createSupplyShockSystem.run` (`supply-shocks.ts:352-377`) calls `advanceSupplyShocks` with the run seed and catalog definitions; `advanceSupplyShocks` rolls annual shocks (`rollSupplyShocks`, `:238-256`), starts/expires records, and revalidates pending exposure.
- **Engine mutation.** Shock records land in `state.supplyShocks.records`; `revalidateSupplyShockExposure` adjusts/refunds `input_delivery` scheduled rows and delays them (`:428-`); notices are appended (`:347`). Prices/fills consume active shocks in `placeInputOrder:728-756` and `inputMarketQuote:82-157`.
- **Scheduler/Night caller.** The supply-shock system runs in the `markets` phase of the standard tick (`systems.ts:144-146`); `deliverDueInputOrders` runs from `market-system.ts:987`. `advanceSupplyShocks` uses `context.completedClock` and `systemSeed(context)` (`supply-shocks.ts:361-362`), so draws are deterministic for a seed (not re-probed).
- **Persisted state/invariants.** `state.supplyShocks.records` bounded and validated by `state/invariants-advanced-systems.ts#assertSupplyShocks` (`:1102-1108`, called `:320`); adjusted scheduled rows keep safe-int amounts (`invariants.ts:1614-1624`). Seeded draws use `uniform(seed,'markets',day,key,0)` (`input-market.ts:708-713, 781-786`) — identical key in quote and order, so no caller-forged outcome.
- **Observation/alert.** `get_input_market` per-product shock fields; `INPUT_ETA_REVISED` notice on short fill; `revalidateSupplyShockExposure` emits shock notices (`:347`). For seed none of the shock-specific fields can be non-neutral in current catalog.
- **Ledger/NAV settlement.** Refunds from rationing adjustments are posted by `revalidateSupplyShockExposure` (ledger/cash change at `:420-422`); irrelevant to seed in current catalog. Prepaid seed cash remains in NAV at par (`scoring.ts:812-814`).
- **Exact source symbols.** `systems.ts#catalogSystemOptions`, `#createStandardSystems`, `#standardSystemNames`; `supply-shocks.ts#createSupplyShockSystem`, `#supplyShockPriceMultiplier`, `#supplyShockRationingPct`, `#rationedSupplyQuantity`, `#activeRationingShock`, `#supplyShockSubstitutes`, `#revalidateSupplyShockExposure`; `input-market.ts#placeInputOrder` (shock/strike branches); `market-input-quote.ts#inputMarketQuote`; `registry/inputs.ts` (ETA notice).

## Guard paths and recovery

- Retry after a strike/short fill is non-destructive: a re-quote is pure (`inputMarketQuote`), and only `order_input` mutates; a new order gets a new `PO-` id.
- A neutral 100% rationing cap deliberately does not emit a shock-naming notice (`activeRationingShock` filters `<100`, `supply-shocks.ts:169-171`), but the standing short fill still trips the mislabelled notice (SS-08).
- Expired shocks stop taxing quotes (`expireSupplyShocks`, `activeSupplyShocks` filter by status and end date).

## Finding pointers

SS-05 (High), SS-08 (Medium) — see [findings-and-fixes.md](findings-and-fixes.md). M-64-1 is **resolved** and is not re-reported here (see README).
