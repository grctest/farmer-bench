# Stage 2 — Mite growth

**Prompt requirement:** does mite pressure rise in warm brood months and stall in cold months, or is it a flat constant?

## What works

- `varroaSeasonFactor(day, tMaxC)` is a bounded warm-brood curve peaking at day 190 with a winter floor of 0.08, thermally scaled by live temperature (`src/farmbench/engine/apiary-quality.ts:48-54,88-99`). Read-only probe: factor ≈0.08 (day 1), 0.11 (day 60), 0.42 (day 120), 1.0 (day 190), 0.63 (day 240), 0.08 (day 365).
- The tick consumes it: `miteGrowth = daily_mite_growth * varroaSeasonFactor(day, wx.tMaxC) * MITE_SEASONAL_GAIN / 4` with `MITE_SEASONAL_GAIN = 16` (`src/farmbench/engine/bees.ts:52,963-967`). Catalog rate is `daily_mite_growth: 0.001` (`catalog/data/apiary/apiary.json:17`).
- Growth can no longer self-arrest at full health: `healthFeedback = max(MITE_GROWTH_HEALTH_FLOOR = 0.15, 1 - healthPct/100)` (`bees.ts:291-298`; `apiary-quality.ts:54`).
- A read-only seed-1 probe of the live formula (real `weatherForRunDay` temperatures) gives an untreated hive ending at ~0.411 mites, crossing the >0.4 alert at day ~287; a no-temperature proxy reaches 0.444 and crosses at day 258. The prior flat ~0.10 year-end value is gone.
- Design intent [[lat.md/weather#Daily weather]] and [[lat.md/livestock#Apiary]] now align with a season-driven mite curve.

## What is broken / missing for an AI agent

- **The 0.5 damage gate is still unreachable.** `MITE_HEALTH_DEBIT_THRESHOLD = 0.5` (`src/farmbench/engine/bees-mite-constants.ts:4`) is applied at `bees.ts:299-304`; the seed-1 probe never crosses it, so `healthPct` stays at 100 and there is no direct honey/health penalty from neglect. The missing seasonal effect is "growth is seasonal" but not "growth reaches damaging levels".
- Alert threshold 0.4 (`bees.ts:642`) is reached only at day ~287, leaving <80 days before the day-365 winter settlement and a 56-day treatment withdrawal that runs past year end — the agent cannot both treat and harvest.
- `apiary.json` still carries `provenance: estimate/low` (`:32`) and the live growth is effectively a code-level gain (16×) rather than a catalog/calibrated band; `CALIBRATED_APIARY.varroaEfficacyPct/WithdrawalDays` (`calibrated-livestock.ts:288-290`) are not tied to the growth curve.

## How to fix

1. Increase the warm-season gain or lower `MITE_HEALTH_DEBIT_THRESHOLD` so an untreated seed-1 hive crosses 0.5 by late summer; keep a treated hive below it. Re-run the 365-day probe after the change.
2. Move the alert threshold earlier (e.g. trajectory-based `predictedAlertDay`) so treatment can complete before the nectar/withdrawal window closes.
3. Bind the seasonal growth parameters to `CALIBRATED_APIARY` bands or register the provisional deviation.
