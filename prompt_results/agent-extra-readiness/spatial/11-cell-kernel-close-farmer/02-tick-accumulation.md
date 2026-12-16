# Stage 2 — Tick accumulation

Question: do M/A/E/N ticks feed all six channels and the unweighted thermal fallback arrays per cell?

## What works

- **source-verified** `updateDirtyChunks` processes every cell of every dirty chunk and calls `accumulateQualityTick` (`kernels.ts:206-227`), which adds all six channels to the running sums, adds `thermalQuality * gddTick` to the thermal sum, adds `thermalQuality` to `thermalUnweighted`, and increments `plain` weight and `thermalCount`. The unweighted thermal sum/count are persisted per cell (`grid-tick.ts:1168-1170`).
- **source-verified** `applyGridTickToState` runs on M/A/E ticks and the Night tick closes instead (see stage 3).

## Gaps

- **Night does not accumulate.** The Night branch closes the day and `continue`s before `updateDirtyChunks` (`grid-tick.ts:1584-1609`), so each cell accumulates on 3 ticks per day, while the per-tick nutrient demand divides the annual total by `GRID_TICKS_PER_YEAR` = 1460 (`grid-tick.ts:1020-1034`). Over a full year the grid therefore applies 1095/1460 = 75% of the modeled annual demand and takes 75% of the intended quality samples.

## Fix

- Either scale the per-tick demand by the actual processing cadence (`PHASES_PER_DAY - 1`) or process cells on the Night tick too (before closing), so the 1460-tick divisor matches the number of kernel applications.
