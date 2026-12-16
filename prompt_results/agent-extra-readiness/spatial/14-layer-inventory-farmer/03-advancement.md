# Stage 3 — Advancement

Question: do M/A/E/N ticks update all running-day quality channels and weights per cell?

## What works

- **source-verified** on M/A/E ticks `updateDirtyChunks` accumulates all six running-day channels and both weights for every processed cell (`accumulateQualityTick`, kernels.ts:206-227; grid-tick.ts:1145-1170), and the Night close folds them into `qDay` (kernels.ts:259-287).
- **source-verified** it writes `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `moistureMm`, `compaction01`, `ph`/`organicMatterPct` (mirrored from field/zone soil), `gddAccum`, `sprayDeposit` and `damage01` (`grid-tick.ts:970-1070`).

## Gaps

- **Eight layers are never advanced in a default run:** `emergence01`, `weedSeedbank01` and the six `q*` rasters are written only by `advanceReservedKernels` under `enableReservedKernels` (`grid-tick.rs? reserved-kernels.ts`), and that flag has no CLI/tool producer (`run-config.ts:299-301`; `grid-tick.ts:1511`).
- `lat.md/spatial-realism.md#Grid truth` understates the live set: it says only N/P/K, moisture and compaction are written, but pH/OM, GDD, spray deposit and damage are written too. The q* channels are the truly dormant ones.

## Fix

- Correct the doc, and either expose the reserved-kernel flag through the tool surface or remove the dormant layers from the inventory until a producer exists.
