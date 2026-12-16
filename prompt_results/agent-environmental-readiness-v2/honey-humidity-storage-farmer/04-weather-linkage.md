# Stage 4 - Weather linkage

## What works (source-verified)

- `relativeHumidityForDay` is computed from the day's temperatures and rain plus a seeded anomaly, and the storage settlement uses it: `bees-winter-storage.ts` reads `wx.relativeHumidityPct` (default 55) and `wx.tMaxC` and feeds `advanceHoneyStorage`, which running-averages ambient humidity/temperature into the stored climate.
- `honeyStorageTempC(ambientTempC)` converts ambient heat to a storage temperature, so a hot day warms the store.
- Honey moisture defaults from ambient humidity (`15 + (RH - 50) * 0.08`, clamped 14-24%).

## Gaps for an agent

- The running average is unweighted by stored mass and uses `(days - 1)` as the weight, so with storageDays starting at 0 the first day divides by 0 (clamped?) - check `advanceHoneyStorage`: `day === 1 ? 1 : min(365, days+1)` guards day 1, but if `storageDays` is 0 on day 2, `(days-1)` = 0 and the average is just ambient - acceptable.
- Storage humidity is not affected by whether the honey is in a sealed structure or open; no storage structure is required.
- The agent cannot see the running-average climate used in settlement without calling the mutating tool.

## Verdict

**Functional**: actual daily weather reaches stored-honey quality at Night.
