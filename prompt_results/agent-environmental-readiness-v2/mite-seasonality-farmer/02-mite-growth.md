# 02 — Mite growth: seasonal or flat constant?

## What the design says

`lat.md/livestock.md` (Apiary) says the daily colony tick composes
`varroaSeasonFactor` with the treatment window factor
(`varroaTreatmentGrowthFactor`), and `lat.md/environmental-systems.md` states
that environmental readiness integrates seasonal Varroa growth from
`src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor`. `lat.md/weather.md`
supplies the daily temperature (`tMaxC`) that the seasonal factor reads.

## What the code does (source-verified)

- `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor` (`:104`) is a
  Gaussian warm-brood curve centred on `VARROA_BROOD_PEAK_DAY = 190` with
  `VARROA_BROOD_SPREAD_DAYS = 70` and a `VARROA_WINTER_GROWTH_FLOOR = 0.08`
  floor; it multiplies by a temperature term
  `0.5 + 0.5 * clamp((tMaxC - 5) / 20)`. It is **not** flat.
- `src/farmbench/engine/bees.ts#createApiarySystem` (`:1153`) feeds
  `rules.daily_mite_growth * varroaGrowthFactor({ day, tMaxC, treatmentElapsedDays }) * MITE_SEASONAL_GAIN / 4`
  into `updateColony` per phase (`bees.ts:1413-1424`).
  `MITE_SEASONAL_GAIN = 26` (`bees.ts:84`) scales the catalog rate so neglect
  reaches the 50% damage gate inside one season.
- `src/farmbench/engine/bees.ts#updateColony` (`:428`) applies
  `miteLevel = min(1, miteLevel + miteGrowth * max(0.15, 1 - health/100))`, so
  full health cannot arrest growth (`MITE_GROWTH_HEALTH_FLOOR = 0.15`), and
  applies health damage only above `MITE_HEALTH_DEBIT_THRESHOLD = 0.5`
  (`src/farmbench/engine/bees-mite-constants.ts:4`).
- Catalog fields are live: `starting_mite_level` (0.1) at
  `src/farmbench/tools/livestock/registry-livestock-bees.ts:372`;
  `daily_mite_growth` (0.001) at `bees.ts:1414`; treatment fields at
  `bees.ts:1537`, `:1541`, `:1544` and
  `registry-livestock-bees-actions.ts:611`, `:683`.

## Runtime probe (seed 1, untreated colony)

| Day | `tMaxC` | `varroaSeasonFactor` | `miteLevel` |
|---:|---:|---:|---:|
| 1 | 9.6 | 0.05 | 0.1003 |
| 60 | 17.3 | 0.09 | 0.1159 |
| 120 | 28.8 | 0.42 | 0.1702 |
| 180 | 29.6 | 0.98 | 0.3420 |
| 210 | 25.4 | 0.93 | 0.4567 |
| 240 | 18.0 | 0.52 | 0.5918 |
| 300 | 2.7 | 0.08 | 0.9319 |
| 365 | 6.7 | 0.04 | 1.0000 |

Mite pressure clearly tracks warm brood months: ~0.10/day in winter-equivalent
conditions versus the peak growth in July/August. Winter carry continues at
0.08 × the thermal term, so it stalls but never fully stops, as documented.

**Verdict: seasonal, live and calibrated.** Not a flat constant.

## What is broken or missing for an AI agent

1. There is no calibration failure here; the seasonal curve, the health
   feedback floor and the damage gate all behave as designed.
2. The season curve is **not** published in absolute future terms. The agent
   sees the current `varroaSeasonFactor` and an alert, but (see
   [01-orientation.md](01-orientation.md)) no
   `predictedThresholdDay`. Without it, the agent must integrate the curve
   itself to decide when to treat.
3. The agent-facing client code expects `predictedThresholdDay` to be a
   number (`apiary-desk.tsx:245`), so the missing value is visible as a
   dead readout.

## Fixes

- Publish `predictedThresholdDay` (and optionally a projected load at the next
  survival checkpoint) from the observation projection and
  `get_apiary_quality`, using the same `varroaSeasonFactor` and
  `MITE_SEASONAL_GAIN` constants the tick uses.
- No change needed to the seasonality mechanics themselves.
