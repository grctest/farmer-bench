# Stage 5 — Price path link

**Question:** does `stepMarketPrices` produce the close that the forecast is
supposed to predict?

## What the source shows

- `src/farmbench/engine/markets.ts#stepMarketPrices` writes `pricesCents` and
  `lastClose` each evening, and `src/farmbench/engine/market-system.ts#createMarketSystem`
  records them through `markets.ts#recordMarketClose` into the bounded
  `closeHistory`.
- The price resolver (`marketing-plan.ts#cachedPriceResolver`) reads exactly
  that history entry for `(yearIndex, day)` and the crop quote.
- When history is missing and `allowReplayFallback` is true,
  `marketing-plan.ts#marketClosesForDay` replays `stepMarketPrices` from a bare
  `createMarketState()`; that replay omits catalog base prices, report-day steps
  and price-spike overlays, so it can disagree with the live close. Tool callers
  do not enable the fallback.

## Verdict

**Works with a caveat.** The primary link (recorded close → forecast) is exact.
The replay fallback is an inconsistent second path (F2, Low), inert on the tool
surface.

## Evidence

Source-verified: `engine/markets.ts#stepMarketPrices`, `#recordMarketClose`;
`engine/marketing-plan.ts#marketClosesForDay`, `#cachedPriceResolver`.
