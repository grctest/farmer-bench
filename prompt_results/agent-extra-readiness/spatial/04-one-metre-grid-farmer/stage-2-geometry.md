# Stage 2 — Geometry

Question: drive `createGridRef` for a 1 m field; do rows, cols and `CHUNK_CELLS` yield the expected raster count?

## Source evidence

- `CHUNK_CELLS = 64` (`src/farmbench/engine/spatial/grid.ts:17`).
- `gridGeometryFor(widthM, heightM, cellM)` (`grid.ts:50-85`) validates positive finite dimensions and `cellM ∈ {1,5,10}`, then:
  - `cols = max(1, ceil(widthM / cellM))`
  - `rows = max(1, ceil(heightM / cellM))`
  - `cells = rows * cols`
  - `chunkCols = ceil(cols / 64)`, `chunkRows = ceil(rows / 64)`, `chunks = chunkRows * chunkCols`
- `createGridRef` (`grid.ts:86-105`) wraps that result with `fieldId` and `cellM`.
- `chunkCellRange` (`grid.ts:184-191`) clamps edge chunks to the remaining rows/cols, so the last chunk may be short.

Example: a 200 m × 200 m field at 1 m → 200 × 200 = 40,000 cells, 4 × 4 = 16 chunks of 2,500 cells each. A 40-acre field (~404.7 m square) → 405 × 405 = 164,025 cells, 7 × 7 = 49 chunks, with short edge chunks.

## What is missing

- Nothing structural. The only caveat is that `cells` is a full rectangle, so non-rectangular fields over-count area (headland cells are included in rollups and in the zone-strip mapping).

## Assessment

Geometry is a single authority used by allocation, LOD estimates, persistence and scenario `gridRef` construction (`lat.md/spatial-internals.md#Cell addressing and hashing`). Correct by inspection; not probed.

Runtime behavior: **not re-probed**.
