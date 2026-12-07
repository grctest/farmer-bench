# Stage 2 — Seeded daily path

Gate: **Fully functional**.

Does `stepMarketPrices` produce a deterministic, mean-reverting path under a
fixed seed across repeated runs?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | none directly; driven by the markets TickSystem |
| Handler | `stepMarketPrices` (`markets.ts:498-572`) |
| Engine mutation | rewrites `pricesCents`, `basePricesCents`, `lastClose` (`markets.ts:566-571`) |
| Scheduler/Night caller | `createMarketSystem` calls it every tick (`market-system.ts:341-347`); system registered at `systems.ts:207` |
| Persisted state | `lastClose` makes the close idempotent within a day (`markets.ts:511-514`) |
| Observation/alert | via `get_market_prices` |
| Ledger/NAV settlement | none at this stage |
| Source symbol | `src/farmbench/engine/markets.ts#stepMarketPrices` |
| Evidence | source-verified |

## Trace

- Draws use `normal(seed, 'markets', day, rngPhaseCoordinate(yearIndex, 'evening', ...))`
  so the path is a pure function of seed + year/day (`markets.ts:517-525`,
  `547-555`). Same seed replays exactly.
- Mean reversion: `deviation = (1 - DAILY_MEAN_REVERSION) * priorDeviation + shocks`
  with `DAILY_MEAN_REVERSION = 0.12` (`markets.ts:408`, `556-557`).
- Only the `evening` phase mutates; other phases return state unchanged
  (`markets.ts:511`).
- Day is validated to `1..365` and `yearIndex >= 0` (`markets.ts:505-510`).

Determinism is source-verified; the exact seed-42 sequence was not re-probed.
