# Stage 2 - Seeded daily path: does `stepMarketPrices` produce a deterministic, mean-reverting path under a fixed seed?

**Status: works.**

## Probe

```sh
# from /workspace/farmer-bench
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts
```

- Fixed seed: `'1'` primary; `'2'` direction check.
- Observed ledger delta: none - pure price path. Observed state delta: the 365-day `cut_flowers` quote vector; two runs under the same seed are byte-identical.
- Captured output: `probes/probe-64-flower-holiday.seed1.out`.

```
PROBE market-path {
  seed: "1",
  sameSeedIdentical: true,
  day1: 664, day45: 658, day93: 661, day204: 621, day250: 574,
  maxDay: 28, maxPrice: 710, minDay: 255, minPrice: 559,
  day45RankAmong365: 130,
  seed2: { day45: 661, day250: 572 },
}
```

## What works

- `stepMarketPrices` (`src/farmbench/engine/markets.ts#stepMarketPrices`, lines 568-642) is a pure function of `(state, seed, day, phase, yearIndex)`. It returns state unchanged outside the evening phase (line 581) and is idempotent within a day via `lastClose` (lines 582-584).
- Every draw is seed-addressed through `normal(seed, 'markets', day, rngPhaseCoordinate(...), ...)` (`src/farmbench/core/rng.ts#normal` → `#uniform`), so there is no mutable generator state. Re-running seed `'1'` reproduced the identical 365-day vector (`sameSeedIdentical: true`).
- Mean reversion is explicit: `DAILY_MEAN_REVERSION = 0.12` pulls the log deviation toward the seasonal target each evening (`markets.ts` line 627), and the stationary-variance correction keeps the level unbiased (line 633).
- The live caller exists: `createMarketSystem` (`src/farmbench/engine/market-system.ts#createMarketSystem`, line 433) calls `stepMarketPrices` at line 469 on every tick, and the markets system is always assembled by `createStandardSystems` (`src/farmbench/engine/systems.ts#createStandardSystems`, line 196; `standardSystemNames` includes `'markets'`).
- The second seed differs only in the realized quote (`day45` 661 vs 658, `day250` 572 vs 574) while the shape is stable - the direction of the result is seed-stable.

## What is broken or missing

Nothing at this stage. One caveat carried forward: the path is deterministic but the seeded noise band (±~8%) is much wider than the 4% seasonal pulse, so "mean-reverting" does not imply the pulse is visible (stage 3).

## Source symbols inspected

- `src/farmbench/engine/markets.ts#stepMarketPrices`, `#seasonalMarketFactor`, `#createMarketState`
- `src/farmbench/core/rng.ts#normal`, `#uniform`, `#rngPhaseCoordinate`
- `src/farmbench/engine/market-system.ts#createMarketSystem`
- `src/farmbench/engine/systems.ts#createStandardSystems`, `#standardSystemNames`
- `src/farmbench/engine/markets.ts#recordMarketClose`
