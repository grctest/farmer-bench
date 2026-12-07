# Stage 2 - Seeded daily path

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Deterministic seeded draws | `normal(seed, 'markets', day, coordinate(...))` | `src/farmbench/engine/markets.ts:517` | source-verified |
| Mean reversion | `DAILY_MEAN_REVERSION = 0.12` | `src/farmbench/engine/markets.ts:408`, `:557` | source-verified |
| Once per evening | returns unchanged unless `phase === 'evening'`; skips a repeat close | `src/farmbench/engine/markets.ts:511` | source-verified |
| Nightly caller | the markets system steps every simulated day | `src/farmbench/engine/market-system.ts:341` | source-verified |
| Idempotent same-day step | `lastClose` guard | `src/farmbench/engine/markets.ts:512` | source-verified |

## Trace

On the evening phase the market system calls `stepMarketPrices`, which draws a common shock and a per-crop shock from the seeded RNG, mean-reverts each crop's log deviation, and multiplies the seasonal target. The same seed and day reproduce the same close, and a repeated call on the same day is a no-op.

## What works

The path is deterministic, mean-reverting and stepped once per day by a live nightly system.

## What is broken

Nothing.

## Fix

None.
