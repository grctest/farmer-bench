# Stage 4 — Base prices

**Question:** do `BASE_PRICES_CENTS` and `DEFAULT_PRICE_PROFILES` come from
catalog provenance or hard-coded literals?

## What the source shows

- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` is a literal table
  (corn 500c, soybean 1200c, …) with per-crop peak days, and
  `#BASE_PRICES_CENTS` is derived from it. `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE`
  tags the fallback `code-literal:markets.ts#BASE_PRICES_CENTS`, confidence
  `low`.
- The live opening does **not** use those literals for base prices:
  `src/farmbench/engine/scenario.ts` builds `marketBasePrices` from
  `crop.base_price.amount_cents` and provenance rows
  `catalog:<crop>#provenance.economics` (confidence from the crop catalog), then
  calls `createMarketState(prices, provenance)`.
- Volatility and mean reversion (`COMMON_DAILY_VOLATILITY`,
  `CROP_DAILY_VOLATILITY`, `DAILY_MEAN_REVERSION`) remain literals consumed by
  `stepMarketPrices`, with no provenance at all.
- `createMarketState` falls back to the code-literal provenance only when a
  crop has no supplied row.

## Verdict

**Partly resolved (F1, Low).** Base prices are sourced in real runs; the fallback
table and the volatility constants are hard-coded and untagged by any register.

## Evidence

Source-verified: `engine/markets.ts#DEFAULT_PRICE_PROFILES`,
`#BASE_PRICES_CENTS`, `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE`,
`#createMarketState`; `engine/scenario.ts`.
