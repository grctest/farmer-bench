# Stage 4 — Queen failure (winter-colony-survival farmer)

**Purpose.** Does queenless population loss and `manage_bees requeen` actually recover a failed queen?

## What works

Catalog `annual_queen_failure_probability=0.175`, `queenless_population_loss_per_week=0.075`, `requeening_recovery_days=25`, `queen_population_recovery_rate_per_day=0.02` (`apiary.json:24-27`). The tick runs three seeded checkpoints (`[1,120,240]`) with per-checkpoint probability `1-(1-0.175)^(1/3) ≈ 0.062`, transitions queenright→queenless, applies `queenlessMortalityRate = 1-(1-0.075)^(1/(7*4))` (`bees.ts:956-980,1124-1127`), and recovers `recovering → queenright` after `requeenUntilTick` with population rising toward a cap (`:948-955,1192-1206`). `manageBeesRequeue` (`registry-livestock-bees-actions.ts:726-835`) consumes a `requeening` dose, sets `queenStatus='recovering'`, `requeenUntilTick`, `queenPopulationRecoveryCap`, and posts the cost; the alert advertises it (`bees.ts:799-806`). `source-verified`.

## What is broken / missing

**OPEN F37-03 (MEDIUM) — day-1 checkpoint preempts orientation.** `queenCheckpointDays = [1,120,240]` (`bees.ts:956`) includes day 1, so a fresh colony can go queenless on the first day before the agent has observed or fed it. With ~6% per checkpoint this is a small but real chance of an unpreventable early failure. `source-verified`.

## How to fix

Move the first checkpoint past the first observable briefing (e.g. day 30), or gate the day-1 checkpoint on an observation/husbandry action so the agent has a fair chance to respond.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Requeen functional; first checkpoint can fire on day 1. Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the calibrated survivor curve is still advisory and the day-1 queen checkpoint preempts orientation.
