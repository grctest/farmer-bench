# 03 — Advancement

## Question

Do M/A/E/N ticks update all running-day quality channels and weights per cell?

## Answer

**The running-day accumulators and weights are advanced every phase; not all raster layers are.** The default tick writes only a documented subset of layer rasters.

## What the docs say

- `lat.md/spatial-realism.md#Grid truth`: "By default the live tick reads or writes only the N/P/K, moisture and compaction layers; `q_day` is closed from the `GridFieldEntry` running-day accumulators, never from the six `q*` rasters. The remaining layers are allocated, seeded, hashed and snapshotted but are not advanced or read ... unless a run opts into the reserved-kernel seam."
- `lat.md/spatial-internals.md#Cell kernels`: `accumulateQualityTick` collects per-channel GDD-weighted samples; the Night close computes `q_day = prod Q_c^s_c`.

## Source verification

- `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` calls `accumulateQualityTick(running, weight, { waterQuality, nutrientQuality, thermalQuality, pestQuality, physicalQuality, managementQuality, gddTick })` and then adds every one of the six `runningDayQ` channels and both `tickWeight` arrays per cell.
- `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` reads the six accumulators, calls `closeDayCell`, writes `qDay`, then calls `qualityChannelMean` for every `QUALITY_CHANNELS` entry and resets the accumulators.
- `src/farmbench/engine/spatial/grid-tick.ts#advanceReservedKernels` (from `src/farmbench/engine/spatial/reserved-kernels.ts`) writes `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01`, and the six `q*` rasters only when `enableReservedRasterKernels` is true (`src/farmbench/engine/run-config.ts#reservedRasterKernelsEnabled`).
- The default path writes: `moistureMm` via `waterCellTick`; `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa` through nutrient uptake when a crop has demand; `ph`/`organicMatterPct` as mirrors of scalar/zone soil; `compaction01` as a scalar mirror; `sprayDeposit`/`damage01` from `sprayDepositCell`; and `gddAccum` only when a crop is active.

## Runtime probe (`--seed 1`)

On a 64×64 m realism field, after a fallow day (4 phases):

- Accumulators immediately before the Night phase: `water: 3`, `nutrient: 3`, `thermal: 0`, `pest: 2.4975`, `physical: 3`, `management: 3`; `tickWeight: 3`; `tickWeightThermal: 0` (no crop → no GDD).
- After Night on the fallow field: all six accumulators reset to `0`, `qDay` stayed `1`, and `q*` raster means remained `0`. `isCroppedField` is false, so `closeNightChunks` is not called; the Night branch clears accumulators and deletes `gridQuality.fields[fieldId]`.
- Only `moistureMm` changed from the seeded mean; the other 17 layers stayed at seed values on this fallow day.
- With `runConfig.enableReservedRasterKernels = true`, the reserved run populated `qPest: 0.8275` and `weedSeedbank01: 0.04`, while `qWater`, `qNutrient`, `qThermal`, `qPhysical`, `qManagement` were neutral `1`.

## What works

- All six quality channels accumulate per cell in the running-day accumulators when the field is ticked.
- Night closes a cropped field's `qDay` from those accumulators and writes the closed quality back into canonical state (`gridQuality`).
- `gridQualityFactorFor` is live in settlement (`src/farmbench/engine/crop-completion.ts:1434`, `src/farmbench/engine/crop-completion-harvest.ts:735`, `src/farmbench/engine/observe-views.ts:4306`), so closed quality can change yield/quality.

## What is broken or missing for an agent

1. **Declared layers are not all advanced by default.** The `q*` rasters, `emergence01` and `weedSeedbank01` stay at seed values on the default path. This matches the docs, but the agent-facing tool does not say which layers are live vs seed-only.
2. **`DEFAULT_ADVANCED_LAYERS` is not used by the engine.** It lives in `src/farmbench/engine/spatial/layers.ts:98` and is consumed only by the dashboard `spatialView`; `get_grid_status` does not expose it. Its list includes `ph`, `organicMatterPct` and `gddAccum` even though those are mirrors / crop-dependent.
3. **A fallow seeded field produces no `qDay` settlement.** With `--seed 1`, `F-001` is fallow; after a full day `lastNightClosed` is `null`, `fieldQDay` is `1` and `qDayByZone` is `{}`. An agent cannot tell "no crop to close" from "grid tick did not run".
4. **Night is a real fourth kernel slice** (documented), but the probe shows `tickWeightThermal: 0` without a crop, so the thermal channel contributes nothing until planting.

## How to fix

- Include `advanced`/`seed-only` status per layer in `get_grid_status` using `DEFAULT_ADVANCED_LAYERS` (single source of truth).
- Include `cropped: false` / `closeSkippedReason: "no-live-crop"` in the `liveGrid` payload when the Night branch skips `closeNightChunks`.
- If the benchmark requires all layers to be live in a normal year, advance `q*` rasters from `qualityChannelMean` on the default path (or make the reserved-kernel seam the default); otherwise document the seed-only behavior in the tool output.
