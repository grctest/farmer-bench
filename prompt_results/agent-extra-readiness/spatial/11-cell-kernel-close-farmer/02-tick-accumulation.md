# Stage 2 — Tick accumulation

Question: do M/A/E/N ticks feed all six channels and the unweighted thermal fallback arrays per cell?

## What the source shows

- `accumulateQualityTick` (`src/farmbench/engine/spatial/kernels.ts:240`) adds the six clamped channel samples (water, nutrient, thermal×GDD, pest, physical, management), plus `thermalUnweighted` and `thermalCount`; `plain` weight +1 and `thermal` weight + max(0, gddTick) per call.
- Live caller: `updateDirtyChunks` in `src/farmbench/engine/spatial/grid-tick.ts:719-920`, which computes the per-cell water/nutrient/thermal/pest/physical/management samples and calls `accumulateQualityTick` for every cell of every dirty chunk, then folds the results into `entry.field.runningDayQ`, `tickWeight`, `tickWeightThermal`, `thermalUnweighted` and `thermalCount` (`grid-tick.ts:906-920`).
- The six `q*` raster layers are written only by the opt-in reserved-kernel seam (`lat.md/spatial-realism.md#Grid truth`); the close reads the running accumulators, not those rasters.

## The GDD slice mismatch

`gddTick` is `max(0, (tMin+tMax)/2 − base) / 4` (`grid-tick.ts:832-838`), i.e. a quarter of the day's GDD per accumulating tick. But Night never calls `updateDirtyChunks`: the Night branch closes and `continue`s (`grid-tick.ts:1210-1260`). Only M/A/E accumulate, so a day contributes three quarters of its GDD to `gddAccum`, `runningDayQ.thermal` and `tickWeightThermal`.

The nutrient demand slice has the same shape: `totals.nitrogenKgHa / GRID_TICKS_PER_YEAR` (`grid-tick.ts:786-795`, `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR = 1460`, `grid-tick.ts:144`) is applied on 1,095 ticks per year, not 1,460.

## Verdict

**Partial.** All six channels plus both fallback arrays are fed, but the per-tick slices assume four accumulating ticks per day while only three run. Thermal **means** are unaffected (same numerator/denominator), but cumulative GDD and nutrient uptake are 25% under the documented budget.
