# Stage 4 - Base prices

Do `BASE_PRICES_CENTS` and `DEFAULT_PRICE_PROFILES` come from catalog
provenance or hard-coded literals?

**Verdict: Partially functional - literals are the fallback, catalog is the live source.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Profiles | code-literal base prices and peak days | `src/farmbench/engine/markets.ts:343-...` |
| Base prices | derived from the profiles | `src/farmbench/engine/markets.ts:464-470` |
| Fallback provenance | explicit `code-literal:markets.ts#BASE_PRICES_CENTS`, confidence low | `src/farmbench/engine/markets.ts:472-480` |
| Run creation | catalog crop base prices and `provenance.economics` supplied | `src/farmbench/engine/scenario.ts:638-665`, `:776` |
| Market init | caller prices override the profiles; provenance recorded per crop | `src/farmbench/engine/markets.ts:490-533` |
| Readout | `priceProvenance` reported per crop | `src/farmbench/engine/markets.ts:536-545` |

## Trace

In a real run the market is initialized with the catalog's crop base prices and
catalog provenance, so `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` are the
fallback used when no market or no catalog value exists (tests, partial
states, `state.market ?? createMarketState()`). The fallback is honestly
labelled low-confidence in its own provenance record rather than passed off as
calibrated.

What is not sourced: the seasonal peak days (`preHarvestPeakDay`,
`harvestPeakDay`) and the volatility/mean-reversion constants are code
literals with no catalog or register backing.

## What works

- Run-opening base prices are catalog-sourced and attributed per crop.
- The fallback declares itself.

## What is broken

- The fallback literals are not backed by `PROVISIONAL_REGISTER` or the source
  register (LO-4), and the seasonal constants are uncalibrated.

## Fix

Register the fallback base prices and seasonal peaks as provisional estimates
(or delete the fallback and fail closed), so every quoted price traces to a
register row.

## Evidence class

source-verified.
