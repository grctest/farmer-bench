# Stage 4 — Price profile state

Gate: **Partially functional** (the named suspect seam is half-true).

Does `createMarketState` carry base price and volatility from catalog
provenance, or from hard-coded constants?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | opening scenario construction |
| Handler | `createMarketState` (`markets.ts:414-454`) |
| Engine mutation | builds `priceProfiles`, `pricesCents`, `priceProvenance`, `basePricesCents` |
| Scheduler/Night caller | `scenario.ts:776` at run creation |
| Persisted state | `MarketState` (`markets.ts:61-75`) |
| Observation/alert | `priceProvenance` per crop (`markets.ts:443-447`) |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/markets.ts#createMarketState`, `src/farmbench/engine/scenario.ts` |
| Evidence | source-verified |

## Trace

- Base price **is** catalog-backed in a real run: `scenario.ts:638-645` reads
  `crop.base_price.amount_cents`, and `scenario.ts:647-665` attaches
  `catalog:<crop>#provenance.economics` provenance per crop, passed into
  `createMarketState(marketBasePrices, marketBasePriceProvenance)`.
- What is **not** catalog-backed: `preHarvestPeakDay`/`harvestPeakDay`
  (`markets.ts:285-394`), the 4%/10% pulse amplitudes and widths, and the
  daily volatility / mean-reversion constants (`markets.ts:406-410`). These
  are code literals with no source-register row.
- `BASE_PRICES_CENTS` (`markets.ts:232-238`) is only a no-catalog fallback and
  carries low-confidence provenance (`MARKET_BASE_PRICE_FALLBACK_PROVENANCE`,
  `markets.ts:397-404`); it is missing several crops that
  `DEFAULT_PRICE_PROFILES` defines (sorghum, sunflower, canola, …).

So the prompt's premise ("base price constants and volatility bands may be
hard-coded and absent from both provenance registers") is true for volatility
and peak days, but false for base price in the real opening. See
`findings-and-fixes.md#F01-1` and `#F01-2`.
