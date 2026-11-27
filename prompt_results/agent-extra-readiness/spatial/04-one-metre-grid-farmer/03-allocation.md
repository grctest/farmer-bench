# Stage 3 — Allocation

Question: drive `allocFieldGrid` — are rasters really allocated per layer, or is it a no-op helper?

## Source-verified allocation

`src/farmbench/engine/spatial/layers.ts#allocFieldGrid:97-129` creates one `Float32Array(grid.cells)` for each of the 18 `LAYER_NAMES` (N/P/K, pH, OM, moisture, compaction, emergence, GDD, spray deposit, weed seedbank, damage, six q-channels), fills soil layers from `AllocSoils`, allocates the six `QUALITY_CHANNELS` running-day arrays plus `tickWeight`, `tickWeightThermal`, `qDay` (filled 1), and stores soil capacity/wilting point. `#seedSoils:137-159` then adds seeded per-cell N/moisture noise keyed by chunk phase and cell index.

Live callers: `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:409-416` (run path), `src/farmbench/engine/spatial/io.ts:86` (restore), plus tests. `ensureFieldGrid` calls `decideLOD` before allocation and stores the warning on the entry (`grid-tick.ts:392-437`).

## Runtime probe [runtime-probed]

`pure.ts`: `allocFieldGrid('f1',20,20,1,soils)` → **18** layer keys, each Float32Array length **400** (20×20), `qDay[0] = 1`. `state.ts` confirmed a 1 m realism field with 161,800 cells and 52 chunks in the live opening state.

## Verdict

**Works [source-verified + runtime-probed].** Allocation is real typed-array storage, not a documented no-op. The earlier audit's F2 (cell-count mismatch causing reallocation each tick) is no longer present: `ensureFieldGrid:403` compares `existing.field.grid.cells === gridGeometryFor(...).cells`.

## Fix

No source change. Add a unit assertion that consecutive `ensureFieldGrid` calls return the same entry reference for unchanged seed/geometry/LOD.
