# Stage 5 — Provenance registers

**Question:** do `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` actually back the
quoted base prices, or are they dead data?

## What the source shows

- `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` and
  `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` contain rows for
  engine constants such as MRTN bands, GDD bases, the fish price,
  `supply-shock-average-price-multiplier`, `fsa-2026-reference-prices` and
  `market_analyst`. Neither contains a row for a crop market base price or for
  the daily volatility constants.
- The registers are not dead: `assertProvisionalCoverage`,
  `aggregateCoverage`, `evidenceStatusReport`, `provenanceGapReport` and
  `summarizeCalibrationSourceCoverage` consume them, and `get_observation` can
  publish the gap report when opted in.
- Base-price provenance travels on a different channel: the crop catalog's
  `provenance.economics` object copied into `MarketState.priceProvenance`, and
  `marketPriceProvenance` is surfaced on lot observations.

## Verdict

**Confirmed suspect for the fallback/literals (F1), not for the live catalog path.**
The registers back many constants but do not back the quoted market base
prices or volatility; the base price's provenance is catalog-JSON metadata, not
a register row. The registers are not dead data, just not the authority this
lens assumed.

## Fix

Add register rows for the market fallback table and the volatility constants
(or delete the fallback table in favour of catalog-only with a fail-closed
error), and cite `provenance.economics` in the market observation.

## Evidence

Source-verified: `catalog/provisional.ts#PROVISIONAL_REGISTER`,
`catalog/source-register.ts#SOURCE_REGISTER`, `engine/markets.ts#createMarketState`,
`engine/scenario.ts`.
