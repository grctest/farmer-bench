# Stage 2 — Tick accumulation

**Question:** do M/A/E/N ticks feed all six channels and the unweighted thermal fallback arrays per cell?

## What the docs promise

- `lat.md/spatial-internals.md#Cell kernels`: `accumulateQualityTick` collects per-channel samples; the grid tick runs the same water/ET/GDD/nutrient slice in every phase, Night included, so 1,460 slices run per 365-day year.
- `lat.md/spatial-realism.md#Grid truth`: `q_day` is closed from the running-day accumulators, never from the six `q*` rasters.

## What the code does (source-verified)

- `updateDirtyChunks` (`src/farmbench/engine/spatial/grid-tick.ts:891`) loops every cell of every dirty chunk and, per cell:
  - computes `waterCellTick` → `waterQuality = ET / ET0` (or 1 when ET0 is 0),
  - computes `thermalQuality` from heat/frost stress and `nutrientCellTick` → `nutrientQuality`,
  - calls `accumulateQualityTick(running, weight, { waterQuality, nutrientQuality, thermalQuality, pestQuality, physicalQuality, managementQuality, gddTick })` (`grid-tick.ts:1166`),
  - adds the per-cell running sums into `entry.field.runningDayQ.*` and the weights into `tickWeight`, `tickWeightThermal`, `thermalUnweighted`, `thermalCount` (`grid-tick.ts:1207-1227`).
- `accumulateQualityTick` (`src/farmbench/engine/spatial/kernels.ts:237`) accumulates:
  - `running.water|nutrient|pest|physical|management` (plain sum),
  - `running.thermal += thermalQuality * max(0, gddTick)`,
  - `running.thermalUnweighted += thermalQuality` and `weight.thermalCount += 1` (the zero-GDD fallback),
  - `weight.plain += 1`, `weight.thermal += max(0, gddTick)`.
- `gddTick` is derived per cell from the crop's base temperature: `max(0, (tMin + tMax)/2 - baseTempC) / 4` (`grid-tick.ts:1127`). When no active crop exists, `gddTick = 0` (fallback path).
- Every phase runs the slice: the Night branch calls `runCellKernels()` before closing (`grid-tick.ts:1719`); M/A/E call it at `grid-tick.ts:1843`. So Night is a real fourth slice, matching the doc.
- The same slice is reached through the public loop: `createAgronomySystem` tail (`src/farmbench/engine/agronomy.ts:2467`) → `applyGridTickToState`.

## Runtime evidence

- Probe P2 (frozen March, 64×64, 4,096 cells): `dayClose.gddWeight = 0`, `thermalFallbackCells = 4096`; after the close `tickWeightsAfterCloseMax = 0` and `runningAfterCloseMax = 0` showed the slices had written and then been cleared.
- Probe P4: the "same seed allocates identical rasters; different seed differs" and "two identical M-ticks hash identically" tests pass, confirming the tick samples are seed-addressed and deterministic.

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- **Works:** all six channels and the unweighted thermal sum/count are accumulated per cell on every dirty chunk in all four phases; the fallback arrays are populated (`thermalUnweighted` at `grid-tick.ts:1224`, `thermalCount` at `1226`).
- **Caveat (observed):** accumulation only happens for dirty chunks. A clean chunk (no work, no rain, no hail, no zone commit) receives no samples, so its channel means are zero/tickWeight 0 and the Night close leaves the prior `q_day` in place (`grid-tick.ts:1437-1439` skips closing). This is documented intent ("clean chunks are skipped"), not a defect, but it means an idle field does not refresh `q_day`.
