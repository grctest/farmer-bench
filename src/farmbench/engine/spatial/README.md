# Spatial Simulation (Grid Truth Engine)

This folder implements the square-metre raster truth engine described in realism/02: per-field grids, structure-of-arrays raster layers, pure per-cell kernels, per-cell weather fields, snapshot/restore I/O, coverage rasterization, and the Phase-2 §B tick wiring that applies grid updates at the tail of the agronomy slot. All stochastic draws are seed/stream-addressed so worker count and iteration order never change results.

| File                                   | Purpose                                                                                                                    |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| [grid.ts](./grid.ts)                   | Grid indexing truth: `GridRef` metre-to-cell mapping, 64x64-cell chunks, and dirty-bit bookkeeping with pure integer math. |
| [layers.ts](./layers.ts)               | Structure-of-arrays raster layers backing per-cell soil, moisture, nutrient, and health state.                             |
| [kernels.ts](./kernels.ts)             | Pure per-cell update kernels applied uniformly across dirty chunks.                                                        |
| [weather-field.ts](./weather-field.ts) | Per-cell weather downscaling from the field-local daily weather draw.                                                      |
| [coverage.ts](./coverage.ts)           | Work-order coverage rasterizer mapping implement passes onto grid cells.                                                   |
| [io.ts](./io.ts)                       | Snapshot, restore, headland handling, and benchmark helpers for grid state.                                                |
| [grid-tick.ts](./grid-tick.ts)         | Tick wiring that runs M/A/E ticks on dirty chunks and closes `q_day` at Night for cropped chunks.                          |
| [parallel/](./parallel/README.md)      | Parallel sharding, worker pool, rollup cache, LOD, and snapshot deltas for grid execution.                                 |

## Plan alignment and progress

This is the realism/02 spatial track (Phase 2 §B): grid truth enters the tick after the scheduler system and before livestock, and is a no-op by reference for `standard` runs without a `gridRef` so the legacy path stays bit-identical. Changes here can affect replay hashes for grid-enabled runs; keep reductions sorted by chunk id and keep RNG addressing stable.
