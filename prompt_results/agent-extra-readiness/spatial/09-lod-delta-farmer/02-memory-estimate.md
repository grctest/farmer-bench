# Stage 2 — Memory estimate

Question: drive `estimateGridMB` past `DEFAULT_MAX_GRID_MB`; is the projection correct and bounded?

## What the source shows

- `estimateGridMB(cells, layers)` validates non-negative safe integers and returns `cells × layers × 4 / 1,048,576` (`src/farmbench/engine/spatial/parallel/lod.ts:49`). Correct arithmetic for Float32 SoA rasters.
- `DEFAULT_MAX_GRID_MB = 256` (`lod.ts:45`) and `LAYER_BYTES = 4` (`lod.ts:42`).
- `GRID_ESTIMATE_LAYERS = LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2` = 29 (`src/farmbench/engine/spatial/grid-tick.ts:153`). `gridMemoryBytes` in `src/farmbench/engine/spatial/layers.ts:359` counts exactly the same 29 arrays (18 layers + 2 weights + 6 runningDayQ + qDay + 2 thermal), so the estimate and a resident grid agree.
- `cellsAt` uses `gridGeometryFor(widthM, heightM, cellM).cells` when dimensions are supplied (`lod.ts:57`), matching allocation geometry; the live caller always supplies dimensions (`grid-tick.ts:459-463`).

## The bound is per field, not per run

`ensureFieldGrid` passes one field's `base1mCells` (`grid-tick.ts:452-463`); `maxGridMB` is applied to each field independently. The largest land parcel is 240 acres (`lat.md` land parcels; `dads-place-240`), i.e. ~971,246 m² → 971,246 × 29 × 4 ≈ 107.4 MB, still below 256 MB. Crossing the cap would need ~571 acres of contiguous field.

## Can an agent drive it past the cap?

No. `maxGridMB` is only an optional function argument (`grid-tick.ts:447`, `grid-tick.ts:1135`); no run-config field, CLI flag or tool exposes it (grep over `src/farmbench/runner`, `cli`, `tools` finds no `maxGridMB`). `applyGridTickToState` is always called with the default in live runs.

## Verdict

**Projection: PASS (correct and exact).** **Boundedness: PASS.** **Agent-drivable: FAIL** — the agent cannot size a grid past `DEFAULT_MAX_GRID_MB` through the public surface, so this stage of the persona loop has no reachable trigger.
