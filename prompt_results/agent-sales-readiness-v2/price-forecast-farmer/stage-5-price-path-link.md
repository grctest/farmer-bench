# Stage 5 — Price path link — price-forecast farmer

**Status: WORKS — a real evening close exists for the forecast to predict.**

## What works
- `stepMarketPrices` (`engine/markets.ts:459-534`) advances prices only on the evening phase with `lastClose` idempotence; mean-reverting log deviations use seeded streams. (**source-verified**)
- `marketClosesForDay` (`engine/marketing-plan.ts:51-75`) deterministically replays `stepMarketPrices(market, seed, currentDay, 'evening', year)` through the target day (bounded by `PRICE_HISTORY_MAX_DAYS = 3650`) and `realizedMarketPriceCents` reads the close. (**source-verified**)
- Probe: replayed corn close on day 60 seed 1 was 470c, against which the forecast was scored. (**runtime-probed**)

## Broken / missing
- The replay calls `createMarketState()` with no catalog base prices, while live runs pass catalog bases via `scenario.ts:446-464,557`, so verification and trading bases can differ. (**source-verified**)
- The cache is bounded (`PRICE_HISTORY_CACHE_LIMIT = 32`), so a wide multi-target audit evicts and replays again — correct but expensive; not a correctness defect. (**source-verified**)

## Fix
- Pass the run's catalog base-price/provenance map into the calibration resolver so forecast error is measured against the traded price path.

## Evidence
- `engine/markets.ts#stepMarketPrices`, `engine/marketing-plan.ts#marketClosesForDay`, `#realizedMarketPriceCents`, `engine/scenario.ts` market creation.
- Design anchor: `lat.md/events-markets.md#Markets and prices` (evening-only close).
