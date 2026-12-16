# Stage 1 — Orientation

**Question:** does an observation tool expose limit/stop order tools and base
prices with source attribution before any sale?

## What the source shows

- `src/farmbench/tools/registry/markets.ts` registers `place_limit_order`
  (order 36, `M/A/E`) beside `sell_spot` and the futures/contract tools.
- `get_market_prices` (`tools/registry/observe.ts#observeToolEntries`) returns
  the market state including `pricesCents`, `priceProfiles`,
  `priceProvenance`, `basePricesCents` and `closeHistory`.
- `src/farmbench/engine/observe-views.ts` publishes `priceSourceId` per saleable
  lot through `marketPriceProvenance`.
- Parked orders are visible through `state.scheduled` and
  `get_work_orders`/`get_observation` notices.

## Verdict

**Works.** Both surfaces are observable before acting. No gap.

## Evidence

Source-verified: `tools/registry/markets.ts`, `tools/registry/observe.ts#observeToolEntries`,
`engine/observe-views.ts` (`priceSourceId`).
