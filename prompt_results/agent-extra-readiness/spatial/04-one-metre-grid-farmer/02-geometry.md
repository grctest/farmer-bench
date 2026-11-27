# Stage 2 — Geometry

## Question

Drive `createGridRef` for a 1 m field; do rows, cols and `CHUNK_CELLS` yield the expected raster count?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 17) says `createGridRef` defines geometry with `CHUNK_CELLS` chunks, and `lat.md/spatial-internals.md#Cell addressing and hashing` (lines 15-17) requires a canonical cell address independent of chunk layout. `lat.md/catalog.md#Run configuration` says `resolveSpatialConfig`/`parseSpatialCellM` fix grid geometry.

## What works

- `src/farmbench/engine/spatial/grid.ts#createGridRef:45-79` computes `cols=ceil(widthM/cellM)`, `rows=ceil(heightM/cellM)`, `chunks=chunkRows*chunkCols` with `CHUNK_CELLS=64` (line 16) and rejects invalid `cellM`/dimensions.
- `--seed 1` realism field `F-001` is `200 m × 809 m`. The probe called `createGridRef('F-001',200,809,1)` and got `cols:200`, `rows:809`, `cells:161,800`, `chunkCols:4`, `chunkRows:13`, `chunks:52` — exactly `200×809` and `ceil(200/64)×ceil(809/64)`.
- The stored state grid ref agrees at this seed: `widthCells:200`, `heightCells:809`, product `161,800` = engine `cells` (probe `geometry.engineVsStateCellCountMatch:true`).
- `chunkOfCell` and `cellOffsetInChunk` (`grid.ts:97-125`) are pure integer arithmetic, and `cellsOfChunk` (line 177) walks cells in sorted row-major order, so chunk layout cannot reorder reductions.

## What is broken or missing for an AI agent

- **Two parallel `GridRef` shapes.** The state shape in `src/farmbench/engine/state/realism-contracts.ts#GridRef:57-67` uses `widthCells/heightCells/chunkCells/origin*`; the engine shape in `grid.ts#GridRef:22-42` uses `cols/rows/cells/chunks`. `src/farmbench/engine/scenario.ts#buildGridRefForField:267-294` hand-builds the state version instead of deriving it from `createGridRef`. A future formula change in one will silently desync geometry.
- **`assertStateInvariants` does not tie geometry to field size.** `src/farmbench/engine/state/invariants-advanced-systems.ts:316-328` only checks `cellM ∈ {1,5,10}`, finite origins, `widthCells/heightCells ∈ [1,10000]`, and `chunkCells===64`; it never asserts `widthCells === ceil(widthM/cellM)`. A corrupted ref within those bounds passes every tick.
- **No agent-facing chunk/raster count.** `get_grid_status` reports the stored `gridRef` (200/809/64) but not derived `cells`/`chunks`, so the agent cannot verify the 161,800-raster count without doing the math itself.

## Fix

1. Have `buildGridRefForField` call `createGridRef` and project `widthCells=cols`, `heightCells=rows`, `chunkCells=CHUNK_CELLS`, removing the duplicated formula.
2. Extend `assertStateInvariants`' realism grid check with `grid.widthCells === Math.ceil(field.widthM/grid.cellM)` and `grid.heightCells === Math.ceil(field.lengthM/grid.cellM)`.
3. Add `cells` and `chunks` to the `grid` object returned by `get_grid_status` so the agent can verify the count it is told to rely on.

## Evidence citations

`src/farmbench/engine/spatial/grid.ts#CHUNK_CELLS:16`, `#createGridRef:45-79`, `#cellIndex:82-94`, `#chunkOfCell:97-111`, `#cellsOfChunk:176-188`; `src/farmbench/engine/state/realism-contracts.ts#GridRef:57-67`; `src/farmbench/engine/scenario.ts#buildGridRefForField:267-294`; `src/farmbench/engine/state/invariants-advanced-systems.ts:316-328`; `--seed 1` probe fields `geometry`, `orientation.realism1m.gridRef`.
