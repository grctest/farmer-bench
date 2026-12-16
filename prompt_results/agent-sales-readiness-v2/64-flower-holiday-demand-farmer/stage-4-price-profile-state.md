# Stage 4 - Price profile state

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `markets.ts#createMarketState` (484-524), `#DEFAULT_PRICE_PROFILES` (339), `#BASE_PRICES_CENTS` (458), `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (467), `src/farmbench/engine/scenario.ts` market base prices (643-649).

## What works

- `createMarketState` merges the supplied catalog base prices into the default profiles (keeping the flower peak days and unit) and records provenance per crop, defaulting to the documented low-confidence code-literal source.
- In a real run the catalog supplies the flower base prices (650/900 cents per bunch) through `scenario.ts`, so the profiles are not only literals; `marketPriceProvenance` reports where each quote's base came from.

## What is broken

The flower peak days and the pre-harvest/harvest magnitudes remain code literals with no catalog backing (the profile rows carry no provenance of their own).

## Fix

Move the seasonal shape (peak days, premium/discount, width) into the crop catalog's economics block so it is versioned with the base price.
