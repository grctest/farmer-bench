# Stage 1 — Orientation

Question: does an observation tool expose limit/stop order tools and base
prices with source attribution **before** any sale?

Design references: [[tools#Agent tools#Tool registry]],
[[tool-catalog#Tool catalog#Observation and memory]],
[[events-markets#Markets and prices]],
[[marketing-channels#Advice-led spot decisions]].

## What works

- `place_limit_order` is registered in the markets domain
  (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`, entry at
  order 49, lines 376–432), phase `M/A/E`, with no `available(state)`
  predicate, so it is advertised in every morning/afternoon/evening window of
  a fresh run. It is not a placeholder, so
  `src/farmbench/tools/registry.ts#providerVisibleTools` keeps it visible.
- The provider schema can express its real arguments: `priceCents` and
  `expiresDay` are in `src/farmbench/tools/input-schema-fallbacks.json`
  (`"place_limit_order":[... "expiresDay", ... "priceCents" ...]`), and
  `priceCents` is whitelisted as a handler-read key by
  `src/farmbench/tools/input-schema-fallbacks.ts#PRICE_ARGS_USED_BY_TOOL`
  (line 786) despite being in `IGNORED_SALE_PRICE_ARGS`.
- Base prices with source attribution are readable before a sale:
  - `get_market_prices` returns the whole `MarketState`, including
    `priceProvenance` (`src/farmbench/tools/registry/observe.ts`, lines
    890–900).
  - `get_spot_quote` returns the authoritative pre-sale lot quote with
    `enablingTool: 'sell_spot'` (`src/farmbench/tools/registry/quotes.ts#getSpotQuote`,
    lines 105–143).
  - `get_market_standing` exists (`src/farmbench/tools/registry/market-channels.ts`,
    line 442) and the sales observation slice publishes elevator band,
    standing multiplier, processor terms and blacklist with
    `enablingTool: 'get_market_standing'`
    (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`,
    lines 2015–2033).
  - Saleable lots surface base price, grade discount, standing multiplier,
    net quote, authoritative spot quote and `priceSourceId`
    (`observe-views.ts`, lines 1266–1365).

## What is broken or missing for an AI agent

1. **Nothing advertises a limit order until one exists.** The sales slice only
   emits `parkedOrders` when `state.scheduled` already contains a
   `limit_order` (`observe-views.ts`, lines 1468–1490). There is no
   opportunity/lever row for limit orders in
   `src/farmbench/engine/profit-opportunities.ts` (its sell levers name
   `sell_spot`, `sell_direct`, `sign_marketing_contract`, `buy_futures`, … but
   not `place_limit_order`), so discovery depends on reading the raw tool list.
2. **Resting orders cannot be cancelled.** No registered tool removes a
   `kind: 'limit_order'` scheduled item; `manage_markets` only supports
   `enable`/`calendar`/`bid`/`weight`
   (`src/farmbench/tools/registry/market-rhythm.ts`, lines 63–270), and the
   markets group's tool list (`markets.ts`, names at lines 297, 359, 378,
   437, 681, 700, 912, 1141, 1297, 1384, 1418, 2023, 2088) has no cancel verb.
   Combined with the caps below, an order can be live, invisible and
   permanent until it fills or expires.
3. **Visibility is capped and pruned.** `SALES_SLICE_LIMIT` is 4
   (`src/farmbench/engine/observe-views-slices.ts`, line 41), and the whole
   sales projection is pruned to a 900-character budget in
   `SALES_SLICE_PRUNE_ORDER` (lines 48–69), where `parkedOrders` is the eighth
   slice dropped. With four saleable lots and a marketing signal, parked
   orders can disappear from `get_observation` while still resting.
4. **The crossing readout disagrees with the fill engine.** `engineQuoteCents`
   is the raw market price and ignores the order's lot
   (`observe-views.ts`, lines 1475–1477), while the Night fill prices through
   `spotQuoteForLot` (`src/farmbench/engine/market-system.ts`, lines
   1734–1738). Probe P3a/P3b: a lot-only order showed `crossing=false` but
   filled; a product order showed `crossing=true` (460c) but did not fill
   (lot quote 400c).
5. **No stop-order surface at all.** A search of `src/farmbench` for
   `stop_order`/`stopLoss`/`trailing` finds no order kind, tool or engine
   helper; the only order price surface is `place_limit_order`. The
   "limit/stop" framing is half implemented.
6. **`parkedOrders.enablingTool` is `place_limit_order`** (line 1487) — the
   tool that created the order, not one that resolves it. With no cancel tool,
   the hint points an agent back at the action it already took.

## How to fix

- Add a `cancel_limit_order` (or `place_limit_order` action `cancel`) entry in
  `marketsToolEntries` that removes a scheduled `limit_order` by id and emits
  a stable notice; list it as the parked-order `enablingTool`.
- Add a `limit_order` profit-opportunity row (sell-side) in
  `profit-opportunities.ts` so the observation advertises the lever.
- Project `parkedOrders` from the same lot quote the fill uses:
  resolve `inventoryLotId` (or `productId`) and call
  `spotQuoteForLot`, and derive `cropId` from the lot when the order names
  only a lot.
- Raise `SALES_SLICE_PRUNE_ORDER` priority for `parkedOrders`, or move resting
  orders into a dedicated bounded read tool.
- If a stop surface is intended, register a `kind: 'stop_order'` and settle it
  from the same Night close; otherwise remove "stop" from product language.
