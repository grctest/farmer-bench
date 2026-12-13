# Stage 3 — Advancement

Question: do M/A/E/N ticks update all running-day quality channels and weights per cell?

## What the source shows

- `accumulateQualityTick` (`src/farmbench/engine/spatial/kernels.ts:240-270`) accumulates all six channels (water, nutrient, thermal×GDD, pest, physical, management), the unweighted thermal sum/count and both weights; `updateDirtyChunks` calls it for every cell of every dirty chunk (`src/farmbench/engine/spatial/grid-tick.ts:896-920`). **All six running channels advance. PASS.**
- The six `q*` **raster layers** are a different story: they are written only by the opt-in reserved-kernel seam (`grid-tick.ts:936-948`; `lat.md/spatial-realism.md#Grid truth`). `reservedRasterKernelsEnabled` defaults absent (`src/farmbench/engine/run-config.ts`), so in a default run `qWater..qManagement` stay at their seeded zeros forever.
- `emergence01` and `weedSeedbank01` are likewise read/written only in the reserved-kernel block (`grid-tick.ts:880-890`, `937-941`).
- By default the tick reads/writes N/P/K, moisture, compaction, pH, OM, GDD, spray deposit and damage (`grid-tick.ts:745-850`). `gddAccum` is written but has no live reader outside the reserved seam.

## Verdict

**Partial.** Running-day channels and weights: complete. Raster layers: 8 of 18 (emergence, weed seedbank, six q-channels) are inert unless an opt-in flag is set; the docs state this, but the lens "every declared layer is advanced" does not hold for a default season.
