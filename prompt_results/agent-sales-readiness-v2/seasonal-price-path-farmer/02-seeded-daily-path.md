# Stage 2 — Seeded daily path

**Question:** does `stepMarketPrices` produce a deterministic, mean-reverting
path under a fixed seed across repeated runs?

## What the source shows

- `src/farmbench/engine/markets.ts#stepMarketPrices` returns the state unchanged
  unless `phase === 'evening'`, and returns unchanged when
  `state.lastClose` already matches the day (`lastClose` idempotency).
- Deviations are log-scale: `deviation = (1 - DAILY_MEAN_REVERSION) * priorDeviation
  + commonShock + cropShock`, with `DAILY_MEAN_REVERSION = 0.12` and the
  stationary-variance correction `exp(deviation - stationaryVariance/2)`.
- Both shocks come from `normal(...)` on the `markets` stream with phase
  coordinates `(yearIndex, 'evening', 'market'|'crop', id)`, so a fixed seed and
  day reproduce the same close and two crops do not share a draw.
- `src/farmbench/engine/markets.ts#recordMarketClose` appends the close to the
  bounded `closeHistory` (`MARKET_CLOSE_HISTORY_LIMIT`).
- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` and the private
  `COMMON_DAILY_VOLATILITY = 0.006`, `CROP_DAILY_VOLATILITY = 0.012`,
  `DAILY_MEAN_REVERSION = 0.12` are code literals with no provenance register
  (see stage 4 and findings F1).

## Verdict

**Works with a gap.** Determinism and mean reversion are source-verified; the
volatility magnitudes are uncalibrated literals. The `lastClose` short-circuit
also means a replay of the same evening returns the identical object, so no
second step can double-apply.

## Evidence

Source-verified: `markets.ts#stepMarketPrices`, `#recordMarketClose`,
`core/rng.ts#uniform`/`normal` stream addressing.
