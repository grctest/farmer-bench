# Stage 1 — Orientation

**Question:** does a price-observation tool expose the seeded price path and the
current evening close before any sale is attempted?

## What the source shows

- `get_market_prices` is registered at order 19, phase `'*'`, by
  `src/farmbench/tools/registry/observe.ts#observeToolEntries`. Its handler
  returns `state.market ?? createMarketState()` verbatim, so the agent receives
  `pricesCents`, `priceProfiles`, `priceProvenance`, `basePricesCents`,
  `lastClose` and the bounded `closeHistory`.
- `src/farmbench/engine/markets.ts#marketPrice` is the canonical read of one
  crop quote, and `src/farmbench/engine/markets.ts#marketPriceProvenance`
  reports where the base price came from.
- `src/farmbench/engine/observe.ts#buildObservation` publishes the market slice
  each round, so the agent sees the current close without an extra call.
- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
  `manage_markets action=calendar` reads the report calendar and rhythm alerts;
  `action=bid` returns a noisy bid anchored to the close or a lot's quote.

## Verdict

**Works.** The path is fully observable: the closing price, its provenance and
its history are all returned before a sale. No gap at this stage.

## Evidence

Source-verified: `observe.ts#observeToolEntries` (`get_market_prices`),
`markets.ts#marketPrice`, `market-rhythm.ts#marketRhythmToolEntries`.
