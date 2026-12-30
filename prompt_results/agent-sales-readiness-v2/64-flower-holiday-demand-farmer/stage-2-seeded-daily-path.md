# Stage 2 — Seeded daily path

**Question:** does `stepMarketPrices` produce a deterministic, mean-reverting
price path under a fixed seed across repeated runs?

**Outcome:** `works` (`runtime-probed`).

## Probe command and seed

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
```

Fixed seed: `1`, repeated twice; direction check seed `2`. Probe blocks:
`s2-path` and `path-peaks`. Ledger delta: **0** (pure market state; no ledger
entry).

## Observed result

```
sameSeedIdentical: true        // seed 1 run twice, all 365 closes identical
seed2Differs: true
seed-1 cut_flowers close path:
  day1 664 | day28 710 | day45 658 | day93 661 | day203 627 | day250 574
  inside cut window (run days 93–203): mean 653.5, min 624, max 692
  outside cut window:               mean 637.1, min 559, max 710
seed-2: day45 661, day93 662, day203 654, day250 572
```

- `stepMarketPrices` only advances on `phase === 'evening'` and is idempotent
  within a day via `lastClose` (`markets.ts#stepMarketPrices`).
- The deviation from the seasonal target is driven by a common shock plus a
  per-crop shock with `DAILY_MEAN_REVERSION = 0.12`, so the path is bounded and
  mean-reverting (stationary std ≈ 2.8% of base).
- Same seed → byte-identical 365-day path; seed 2 → different path.

## Source symbols inspected

- `src/farmbench/engine/markets.ts#stepMarketPrices`
- `src/farmbench/engine/markets.ts#seasonalMarketFactor`
- `src/farmbench/engine/markets.ts#normal` / `rngPhaseCoordinate`
  (stream-addressed consumption)
- `src/farmbench/engine/markets.ts#DAILY_MEAN_REVERSION`,
  `COMMON_DAILY_VOLATILITY`, `CROP_DAILY_VOLATILITY`

## Notes / fixes

- The seeded path is deterministic, but the amplitude of the seasonal target is
  small compared with the noise: a 4% seasonal pulse sits inside a ±2.8%
  stationary band. See Stage 3 and finding F3.
