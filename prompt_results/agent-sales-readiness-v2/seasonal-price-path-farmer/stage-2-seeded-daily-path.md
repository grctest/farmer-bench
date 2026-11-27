# Stage 2 — Seeded daily path

The persona needs a deterministic, mean-reverting evening close that replays identically under a fixed seed and that does not drift with unrelated domains.

## What works

- `[src/farmbench/engine/markets.ts#stepMarketPrices]` (`markets.ts:364-438`) validates day/year, returns state unchanged outside `phase === 'evening'` (`:377`), and de-duplicates a second close on the same day (`:378-380`).
- It draws a common shock and per-crop shocks through `[src/farmbench/core/rng.ts#normal]` on the `markets` stream with seed/day/phase coordinates (`:383-391,413-421`); deviation mean-reverts with `DAILY_MEAN_REVERSION = 0.12` and a stationary-variance correction (`:392-395,422-430`). `[[lat.md/simulation#Determinism]]`
- `tests/unit/engine/markets-finance.test.ts:34-85` asserts a seeded deterministic path, pulse ordering and catalog-band behaviour; ledger-balance settlement is asserted at `:87-109`.

## What is broken or missing for an AI agent

- Volatility (`COMMON_DAILY_VOLATILITY`, `CROP_DAILY_VOLATILITY`), the reversion rate and pulse/premium constants are private code literals (`markets.ts:272-276`) with no register entry and no provider-facing derivation, so a `marketCatalogSchema` consumer cannot see or adjust them. `[[lat.md/catalog-domains#Registers and realism data]]`
- The step only writes a new close on evening ticks; an agent reading morning/afternoon sees the previous close. That is documented behaviour, but the observation does not say "this is the last evening close" (Stage 1).

## How to fix

- Move volatility/reversion/pulse parameters into a versioned `pricing` section of `MarketCatalogSchema` + `markets.json`, register them in `PROVISIONAL_REGISTER`/`SOURCE_REGISTER`, and thread them through `createMarketState` (also fixes Stage 4).
- Label the quoted price in `saleableLots`/`get_market_prices` as `asOfClose:{yearIndex,day}` so the agent knows it is an evening close.

## Evidence

- `markets.ts:272-276,364-438`; `tests/unit/engine/markets-finance.test.ts:34-85,87-109`; `[[lat.md/events-markets#Markets and prices]]`.
- Probe unrun (EIO); determinism is proven by committed unit test and seed-addressed draw code, not by runtime observation.
