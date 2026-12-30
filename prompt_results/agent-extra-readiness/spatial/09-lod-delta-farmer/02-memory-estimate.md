# 2. Memory estimate — driving `estimateGridMB` past `DEFAULT_MAX_GRID_MB`

## What the design says

`lat.md/spatial-internals.md#Level of detail`: the default cap is 256 MB, `LAYER_BYTES` is 4 (Float32), and `estimateGridMB = cells × layers × 4 / 1,048,576`. The grid tick supplies 18 SoA layers + 6 accumulators + 3 weight/quality arrays (plus two entry-local thermal arrays) as `GRID_ESTIMATE_LAYERS`. `gridGeometryFor` is the single geometry authority so estimate and allocation cannot round differently.

## Source check

- `lod.ts#estimateGridMB` validates non-negative safe integers and returns the projection; `lod.ts#LAYER_BYTES = 4`; `lod.ts#DEFAULT_MAX_GRID_MB = 256`.
- `grid-tick.ts#GRID_ESTIMATE_LAYERS` = `LAYER_NAMES.length (18) + QUALITY_CHANNELS.length (6) + 3 + 2` = **29**, matching `allocFieldGrid` (18 layers + `tickWeight` + `tickWeightThermal` + 6 `runningDayQ` + `qDay`) plus the two `GridFieldEntry` thermal arrays.
- `ensureFieldGrid` builds `LodInput` with `widthM`/`heightM`, so `cellsAt` calls `gridGeometryFor` rather than the `base1mCells / m²` floor approximation; the estimate therefore matches allocation.

## Probe evidence (seed 1)

`probe-02-memory-lod.seed1.ts`:

| Check | Observed |
|---|---|
| Layers used for the live guard | 29 |
| Cap | 256 MB |
| Largest 1 m grid that fits | 2,314,098 cells → 255.999916 MB (`decideLOD` keeps cellM 1, `degraded=false`) |
| One cell more | 2,314,099 cells → 256.000026 MB → `cellM=5`, `estCells=92563`, `estMB=10.24`, `degraded=true`, non-null warning |
| Negative cells / non-integer layers | `RangeError` with named message |
| Live estimate on default seed-1 field | 161,800 × 29 × 4 / 1,048,576 = **17.90 MB** |

The projection is correct and bounded. The boundary is exact to the byte: the guard triggers on the first cell over 256 MB.

## What is broken/missing for an agent

- The helper is not exposed to the agent; the estimate only reaches the agent as `get_grid_status.liveGrid.lod.estMB` (computed by `grid-tick.ts#gridMemoryMBForEstimate` from the allocated grid).
- There is no public way to request a larger grid, so the agent cannot observe the projection crossing the cap during seed 1 (see `01-orientation.md` F-01).
- `lodEstimateParityNote` (`lod.ts#lodEstimateParityNote`) is called only from `layers.ts` (allocation-time scratch helper), not on any public surface; its `deltaCells` is therefore internal-only.

## Fix directions

1. Surface the estimate in `get_grid_status` (already done for the allocated grid) and accept an optional preview input (e.g. `estimateForAcres`) so an agent can plan before a field is acquired.
2. Make the guard reachable (F-01 fix) so the cap boundary is part of the playable season rather than only an engine unit test.

## Evidence

- `probes/probe-02-memory-lod.seed1.ts` / `.out`
- `src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB`, `#LAYER_BYTES`, `#DEFAULT_MAX_GRID_MB`
- `src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS`, `#ensureFieldGrid`, `#gridMemoryMBForEstimate`
