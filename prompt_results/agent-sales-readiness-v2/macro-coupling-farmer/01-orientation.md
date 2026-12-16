# Stage 1 — Orientation

**Question:** can the agent see commodity prices and input quotes together before
deciding on a sale?

## What the source shows

- `get_market_prices` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`)
  returns the market state with `pricesCents` and `priceProfiles`, so the agent
  sees the corn close and its profile base.
- `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` returns
  each product's quote with `commodityMovePct`, `betaCommodity`, `betaEnergy`,
  `energyMovePct`, `priceIndexId` and `macroCouplingReadout`.
- `src/farmbench/engine/observe.ts#buildObservation` carries the market slice and
  input readouts each round.

## Verdict

**Works.** Both sides of the pass-through are visible in one round. No gap.

## Evidence

Source-verified: `registry/observe.ts#observeToolEntries`,
`registry/market-input-quote.ts#inputMarketQuote`,
`engine/input-market.ts#macroCouplingReadout`.
