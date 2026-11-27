# Stage 5 — Price path link

WORKS: a real seeded evening close exists and is replayed deterministically..

## What works

- `stepMarketPrices` advances only on evening, with common and crop shocks plus mean reversion and idempotent `lastClose` (`markets.ts:459-534`); `createMarketSystem` calls it from the system seed (`market-system.ts:234-240`).
- `marketClosesForDay` replays day-by-day up to the target using the same seed (`marketing-plan.ts:52-75`), bounded by `PRICE_HISTORY_MAX_DAYS` (3,650).

## What is broken or missing for an AI agent

- Replay starts from `createMarketState()` fallbacks, so calibration on catalog-overridden crops measures error against a different base than the live run.
- A price spike overlay changes `pricesCents` after the close (`market-system.ts:262-276`), which the replay does not reproduce.

## How to fix

- Thread the live base-price/provenance map into replay and include event overlays if they are part of the verified close.

## Evidence

- Source-verified: `markets.ts:459-534`; `market-system.ts:234-276`; `marketing-plan.ts:52-75`.

Lens: Documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables.

Persona: Seed-1 agent submitting price forecasts with intervals, reading calibration and selling early or late on the forecast.
