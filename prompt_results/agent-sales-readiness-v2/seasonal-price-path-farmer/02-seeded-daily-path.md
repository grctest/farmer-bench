# 2. Seeded daily path

**Question:** does `stepMarketPrices` produce a deterministic, mean-reverting path under a fixed seed across repeated runs?

## Verdict

**Works.** The path is a deterministic AR(1) log-deviation around a seasonal target, stepped only on the evening close and idempotent for a repeated same-day call.

## Source trace

`src/farmbench/engine/markets.ts#stepMarketPrices` (line 582):

- returns `state` unchanged unless `phase === 'evening'` and `lastClose` is not already the current `(yearIndex, day)`;
- draws a common shock from stream `markets` at `COMMON_DAILY_VOLATILITY` (0.006) and a per-crop shock at `CROP_DAILY_VOLATILITY` (0.012), both via `normal(seed, 'markets', day, rngPhaseCoordinate(yearIndex, 'evening', ...))`;
- mean-reverts with `DAILY_MEAN_REVERSION` (0.12): `deviation = 0.88 * priorDeviation + commonShock + cropShock`;
- re-centres around `profile.basePriceCents * seasonalMarketFactor(crop, day, profiles)` and applies the Itô correction `exp(deviation - stationaryVariance/2)`, floored at 1 cent;
- records `lastClose: { yearIndex, day }`.

Live caller: `src/farmbench/engine/market-system.ts#createMarketSystem` calls `stepMarketPrices(market, seed, clock.day, clock.phase, clock.yearIndex)` at line 489 where `seed = systemSeed(context)` and `systemSeed` returns `context.seed ?? 'farmbench'` (`src/farmbench/engine/system-seed.ts`).

## Fixed-seed probe (`probes/probe-market-path.ts`, `--seed 1`)

```json
{
  "seed": "1",
  "deterministic": true,
  "idempotentSameDay": true,
  "nonEveningReturnsSameState": true,
  "seasonalExtremesCorn": { "max": { "day": 134, "factor": 1.03345 }, "min": { "day": 229, "factor": 0.90918 } },
  "realized365": {
    "min": 389, "max": 514, "yearMean": 454.19,
    "preHarvestWindowMeanDay150": 458.91,
    "harvestWindowMeanDay225": 399.45,
    "lastClose": { "yearIndex": 0, "day": 365 },
    "closeHistoryLength": 0
  },
  "deviation": {
    "stdPct": 2.897,
    "stationaryStdPct": 2.825,
    "lag1Autocorrelation": 0.8836
  }
}
```

The stationary standard deviation matches the formula `sqrt((0.006² + 0.012²) / (1 - 0.88²)) ≈ 2.825%`, the lag-1 autocorrelation is 0.884 (mean-reverting), and repeated runs are byte-identical.

`closeHistoryLength: 0` in this probe is expected: `closeHistory` is written by `createMarketSystem` via `recordMarketClose` (`market-system.ts:533`), not by the pure stepper. Section 5 confirms 365 history rows in the live system.

## Caveats

- The volatility and reversion constants are code literals (see [04-price-profile-state.md](04-price-profile-state.md), finding F1).
- There is no per-crop volatility: every crop gets the same `CROP_DAILY_VOLATILITY`. This is the named suspect seam.

## Evidence class

`runtime-probed` (`probes/probe-market-path.ts`, seed 1) + `source-verified` (stepper and caller chain).
