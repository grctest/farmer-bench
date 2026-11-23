# Stage 1 — Orientation

Before entering a hedge, the agent needs to see contract expiries, a term structure of quotes by delivery day, and its open positions. The read surface is partially healthy: `get_market_offers` returns a live spot quote and a flat forward offer, and `get_profit_levers` advertises the `buy_futures` lever. But there is no expiry field, no curve, no positions view and no futures deadline in `buildObservation`, so the agent cannot read a term structure or even see that it holds a futures position.

## What works

- `get_market_offers` is a live read-only tool (`src/farmbench/tools/registry/observe.ts:1321-1371`) returning `spotPriceCents` from `marketPrice(market, marketCrop(crop.id))` (`:1339-1340`) and a `forwardPriceCents` (`:1351`) for every priced crop, plus buyer delivery slots. [[lat.md/tool-catalog#Observation and memory]]
- `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:13-43`, `phase:'*'`, `readOnly:true`) calls `visibleProfitOpportunities` with **no** 8-item slice, so the `hedge_futures` lever (`src/farmbench/engine/profit-opportunities.ts:272-275`, enabling tool `buy_futures`) is discoverable through the public tool surface.
- `get_observation` publishes pending inputs, work orders, capacity, opportunities, deadlines and alerts via `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667`; [[lat.md/tools#Observations]]).
- `marketsToolEntries` is assembled once into the registry (`src/farmbench/tools/registry.ts:63,143`), so both `buy_futures` and `close_position` are exposed without duplicate registrations. [[lat.md/tool-domains#Registry groups]]

## What is broken or missing for an AI agent

- **No curve quote and no expiry anywhere in the read surface.** `get_market_offers` returns one spot number and one `forwardPriceCents` per crop (`:1347-1356`). `forwardOfferPriceCents` is `spot × 1.045` (`src/farmbench/engine/marketing-contracts.ts:38,153-166`) with no `deliveryDay` argument, so "near vs deferred" cannot be observed (F-02).
- **Futures positions are invisible.** `buildObservation` has no `market.positions` / futures field; its deadline loop iterates `state.market?.contracts ?? []` only (`src/farmbench/engine/observe.ts:1711-1737`), so an open futures expiry never becomes a deadline or alert (F-03).
- **`hedge_futures` is crowded out of the observation slice.** `visibleProfitOpportunities` (`profit-opportunities.ts:526-539`) ranks `hedge_futures` at relevance 5 unless `coopActive` (`:497-502`), while `buildObservation` keeps only `MAX_OBSERVED_OPPORTUNITIES = 8` (`observe.ts:45,1215-1222`). On a plain crop farm the crop (30), tax (20), five relevance-6 levers and two earlier relevance-5 levers fill the slice, so the futures lever is not in `get_observation`. The agent must know to call `get_profit_levers` (F-07).
- No tool exposes open `FuturesPosition` fields (id, side, expiry, entry price, margin); `get_market_offers` spreads `...market` into its data (`:1362`), which technically includes `positions`, but there is no expiry-aware curve or P&L-at-expiry view to act on.

## How to fix

- Add a `get_futures_curve` read tool that quotes `priceCentsByExpiry` from a new engine function `futuresQuote(market, crop, deliveryDay)` instead of the flat `forwardOfferPriceCents`, and expose `deliveryDay`/`expiryDay` on each quote.
- Add an `openFutures` view to `buildObservation` (`observe.ts:1208-1222`) with each position's `id`, `crop`, `side`, `expiryDay`, `entryPriceCents`, `marginCents` and unrealized P&L, and push `futures:expiry:<id>` deadlines in the loop at `:1711-1737`.
- Raise `hedge_futures` relevance when a market exists (not only `coopActive`) at `profit-opportunities.ts:497-502`, or add a dedicated `futuresActive` branch so the lever survives the 8-item slice.

## Evidence

- Source-verified: `registry/observe.ts:1321-1371`; `observe.ts#buildObservation:667,45,1215-1222,1711-1737`; `profit-opportunities.ts:272-275,397-399,497-502,526-539`; `profit-levers.ts:13-43`; `marketing-contracts.ts:38,153-166`; `registry.ts:63,143`.
- Wiki links: [[lat.md/tool-catalog#Observation and memory]], [[lat.md/tools#Observations]], [[lat.md/events-markets#Contracts and futures]], [[lat.md/tool-domains#Registry groups]].
- One `--seed 1` probe ran (see folder README / F-11); it exposes no futures-specific observation, and no curve value appears in the committed `docs/reference/scripted-year-baseline.json`.
