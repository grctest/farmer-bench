# Stage 3 — Advancement

M/A/E/N ticks must update all running-day quality channels and weights per cell.

## What works

`updateDirtyChunks` (`grid-tick.ts:519-669`) accumulates all six `runningDayQ` channels plus plain/thermal weights and thermal sums for every dirty cell, then calls `markRollupDirty` (`:665`). `closeNightChunks` (`:677-800`) closes `qDay` via `closeDayCell` and zeroes the accumulators; `qDayRollup` (`:788`) produces zone and field quality that reaches scoring through `gridQualityFactorFor` (`:189`, called at `src/farmbench/engine/crop-completion.ts:1297,1503`).

## What is broken or missing for an AI agent

Only `moistureMm`, N/P/K (read) and `compaction01` (read) are touched by the water/nutrient kernels; `ph`, `organicMatterPct`, `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01` and all six `q*` rasters are never advanced. `lat.md/spatial-realism.md:21` explicitly calls these "reserved storage until a kernel consumes them"; `sprayDepositCell` is advisory-only per `lat.md/spatial-internals.md:13`.

## How to fix it

Either (a) write closed per-channel quality into `layers.qWater…qManagement` during `closeNightChunks` and advance the remaining agronomic rasters in `updateDirtyChunks`, or (b) keep them reserved but stop describing the inventory as "advanced" in the docs and tool descriptions. Add a 4-phase seeded test that asserts every `LAYER_NAMES` entry changes at least once.

## Evidence

[source-verified] `grid-tick.ts:519-669,677-800`; `crop-completion.ts:1297,1503`; design disclosure `lat.md/spatial-realism.md:21`. [runtime-probed] `grid-tick-wiring.test.ts` 17/17 pass; changing `phosphorusKgHa[7]` moved `hashCells` `6e566a87→cd6ea103`.
