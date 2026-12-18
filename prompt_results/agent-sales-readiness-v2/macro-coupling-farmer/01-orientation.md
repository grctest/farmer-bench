# Stage 1 - Orientation

**Question:** can the agent see commodity prices and input quotes together
before deciding on a sale?

## The loop

Day opens. To orient, the persona calls two read tools in one round:

- `get_market_prices` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`,
  order 19, phase `*`) returns the whole `MarketState`: `pricesCents` (the
  last evening close per crop), `priceProfiles` (each profile's
  `basePriceCents`, pre-harvest peak day and harvest peak day), `lastClose`
  and provenance.
- `get_input_market` (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`,
  order 74, phase `*`) returns one `inputMarketQuote` per catalog product with
  `unitPriceCents`, `commodityMovePct`, `priceIndexId`, `betaCommodity`,
  `betaEnergy`, `energyMovePct`, supplier standing multiplier, shock/strike
  outcomes, bulk tiers, stock, in-transit quantity and ETA.

Both are callable in every phase, so the two sides of the pass-through can be
read in the same round. The quote even republishes the derived move
(`commodityMovePct`), so the agent does not have to recompute it.

## What works

- Both read paths live and are provider-visible: two registered entries, no
  `available` gate, phase `*`.
- `get_market_prices` returns `pricesCents` and `priceProfiles` together, so the
  agent can see the close and its base side by side.
- `get_input_market` publishes `basePriceProvenance` from the catalog product's
  own `source`/`confidence`, so a base price is never an unlabelled number.

## What is broken or missing

**F7 (Low) - the default observation carries neither side of the macro loop.**
`Observation` has no commodity price board and no input-market quote; it only
carries `marketing` advice signals, `sales` slices and `marketReport`
(`src/farmbench/engine/observe.ts#Observation` fields at lines 2499, 2684,
2982). A text-only agent must know to call both tools; nothing in the per-round
view prompts it.

**F7 (Low) - the quote does not name its reference.**
`inputMarketQuote` publishes `commodityMovePct` but not the commodity
(`corn`), the reference price, the reference base, or the seasonal component.
An agent seeing `-12.39%` cannot tell which market produced it or how much is
season. `macroCouplingReadout` publishes betas but no reference either.

**F7 (Low) - no enabling tool on quote rows.**
Each quote row lacks `enablingTool: order_input`; only the refuge terms and
seed-shortage alerts carry one. The row is a read, but the readiness rule is
that the next action is named.

## Fixes

- In `src/farmbench/engine/input-market.ts#macroCouplingReadout` (or
  `inputMarketQuote`), add `commodityReference: 'corn'`,
  `referencePriceCents`, `referenceBaseCents` and `seasonalPct` so the move is
  decomposable.
- Add `enablingTool: 'order_input'` to each quote row in
  `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`.
- Add one compact macro line to the marketing slice in
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` naming
  the corn move and the input board tool.

## Evidence

source-verified: `tools/registry/observe.ts#observeToolEntries`,
`engine/markets.ts#MarketState`, `tools/registry/markets.ts#marketsToolEntries`,
`tools/registry/market-input-quote.ts#inputMarketQuote`,
`engine/input-market.ts#macroCouplingReadout`, `engine/observe.ts#Observation`.
