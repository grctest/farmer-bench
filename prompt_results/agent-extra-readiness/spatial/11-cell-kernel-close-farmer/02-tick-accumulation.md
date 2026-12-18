# Stage 2 — Tick accumulation

**Question:** do M/A/E/N ticks feed all six channels and the unweighted thermal fallback arrays per
cell?

Design anchor: `lat.md/spatial-internals.md#Cell kernels` — "Night is a real fourth kernel slice
rather than a close-only pass, so a 365-day year applies all 1,460 slices"; `accumulateQualityTick`
collects per-channel GDD-weighted samples.

## What works (source-verified)

- The single live accumulator is `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick`
  (`:237-258`), called from `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` (`:1159`).
  It adds all six quality channels to `running`, adds `thermalQuality * gddTick` to `running.thermal`,
  **always** adds `clampQuality(thermalQuality)` to `running.thermalUnweighted`, and increments
  `weight.plain`, `weight.thermal` (by GDD) and `weight.thermalCount` (`:242-257`).
- Each processed cell writes the per-cell arrays: six `field.runningDayQ[channel]`, `tickWeight`,
  `tickWeightThermal`, `thermalUnweighted` and `thermalCount` (`grid-tick.ts:1200-1220`). These are
  the arrays `closeNightChunks` later reads and the snapshot persists (`:1946-1948`).
- Per-tick weather is a quarter-day slice: precip/ET/GDD divide by 4 (`:1018,1041,1126`), matching
  four phases per day (PHASES_PER_DAY = 4, `lat.md/simulation.md#Absolute day and horizons`).
- **The prior audit's cadence defect is fixed.** `applyGridTickToState` now runs a real Night kernel
  slice: `runCellKernels()` is called at `:1711` inside the `clock.phase === 'night'` branch, before
  `closeNightChunks`. M/A/E calls it at `:1831`. The per-tick nutrient divisor
  `totals.* / GRID_TICKS_PER_YEAR` (`:1076,1089-1090`; `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR`
  = 1460, `:115`) now matches the 1,460 actual kernel applications. The same comment is stated in
  the source (`:1708-1710`) and in `lat.md/spatial-internals.md#Cell kernels:11`.
- `fieldPestQuality` / `fieldManagementQuality` default to 1 when no pest data / no crop
  (`:971-983`), so uncropped or clean cells still feed finite channels.

## What is broken or missing

- No source-verified arithmetic gap remains in this stage. One subtlety, not a defect: the local
  `running`/`weight` scratch objects are zeroed **per cell** at `:1134-1143`, while the per-cell
  arrays accumulate across the day; this is intentional (see stage 6).
- **not-re-probed:** the frozen-March zero-GDD accumulation was not executed here. Static evidence
  is `accumulateQualityTick` above plus `qualityChannelMean` (stage 5).

## Fix

None required. Keep `runCellKernels()` at the head of the Night branch; a future change that moves
it below `closeNightChunks` would silently reintroduce the 3-of-4 cadence bug.

**Evidence:** source-verified with live-caller chain `agronomy.ts#createAgronomySystem` →
`applyGridTickToState` → `runCellKernels` → `updateDirtyChunks` → `accumulateQualityTick`.
