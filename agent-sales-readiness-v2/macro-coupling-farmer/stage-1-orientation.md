# Stage 1 — Orientation

An agent running a macro-coupled input strategy needs to see the commodity close and the beta-adjusted input quote *before* committing cash. This stage asks whether the public tool surface exposes both together. The current tree adds a real read tool (`get_input_market`), so orientation is largely solved, but the generic `Observation` still carries no macro/quote slice.

## What works

- `get_input_market` is a registered read-only tool (`src/farmbench/tools/registry/markets.ts:1211-1259`, spread through `src/farmbench/tools/registry.ts:147`). It computes `commodityMovePct` from `state.market` (`markets.ts:1224-1231`) and returns one quote per catalog product with `unitPriceCents`, `basePriceCents`, `commodityMovePct`, bulk tiers, on-hand/in-transit stock, ETA and active shocks (`src/farmbench/tools/registry/market-input-quote.ts:110-142`).
- Commodity prices are also available through `get_market_prices`/`get_market_offers` (`src/farmbench/tools/registry/observe.ts:1324-1373`), whose `spotPriceCents` is `marketPrice` (`src/farmbench/engine/markets.ts:441-443`) — the same evening close the coupling uses.
- Alerts now point at the read tool: `SUPPLY_SHOCK_STARTED`, `SUPPLY_SHOCK_EXPIRED` and `MARKET_REPORT` map to `enablingTool: 'get_input_market'` (`src/farmbench/engine/observe-alerts.ts:1414-1416`). [[lat.md/tool-catalog#Observation and memory]]

## What is broken or missing for an AI agent

- `buildObservation` (`src/farmbench/engine/observe.ts:1179`) has no `commodityMovePct`, `inputQuote`, `inputQuoteByProduct` or macro alert field. A text-only agent that does not know to call `get_input_market` never sees the adjusted quote at all.
- The read tool does not echo `priceSource: 'engine'`, the base source id, or the betas used. `inputMarketQuote` returns `commodityMovePct` and `unitPriceCents` (`market-input-quote.ts:117-120`) but no attribution, so an agent cannot tell that the quote is beta-derived rather than a raw catalog list price.
- The fallback schema for `get_input_market` lists `unitPriceCents` as an accepted argument (`src/farmbench/tools/input-schema-fallbacks.json`, key `tools.get_input_market`) although the handler ignores all args (`markets.ts:1217` uses `_args`). A caller could believe it supplied a quote.

## How to fix

Add a bounded `macroInputQuotes` slice to `Observation` (top indexed products with `unitPriceCents`, `commodityMovePct`, `basePriceCents`, `priceIndex`, `priceSource:'engine'`), populated from `inputMarketQuote`; add a `macro_move` alert with `enablingTool:'get_input_market'` when `|commodityMovePct|` crosses a published band. Drop `unitPriceCents` from the read tool's fallback entry and return `priceIndex`/betas in its result. [[lat.md/tools#Observations]]

## Evidence

- `src/farmbench/tools/registry/markets.ts:1211-1259` (tool registration + handler); `src/farmbench/tools/registry.ts:147` (registry spread).
- `src/farmbench/tools/registry/market-input-quote.ts:53-142` (quote builder); `src/farmbench/engine/input-market.ts:67-80,652-656` (move + applied beta).
- `src/farmbench/engine/observe.ts:1179` and a symbol scan showing no macro fields; `src/farmbench/engine/observe-alerts.ts:1414-1416` (enabling tools).
- Runtime probe unavailable: every `--seed 1` bun invocation failed with `EIO`/`Input/output error`; no probe result is claimed. Profit/behavior evidence is source- plus artifact-verified ([[lat.md/validity-evidence#Baselines]]).
