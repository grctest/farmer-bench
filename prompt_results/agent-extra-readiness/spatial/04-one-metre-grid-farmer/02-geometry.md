# Stage 2 — Geometry

Question: for a 1 m field, do rows, cols and `CHUNK_CELLS` yield the expected raster count?

## What works

- **source-verified** `spatial/grid.ts#CHUNK_CELLS = 64` (:10) and `gridGeometryFor` computes
  `cols = ceil(widthM/cellM)`, `rows = ceil(heightM/cellM)`, `cells = rows*cols`,
  `chunkCols = ceil(cols/64)`, `chunkRows = ceil(rows/64)`, `chunks = chunkRows*chunkCols`
  (:60-76); `createGridRef` validates the field id and returns the geometry (:79-90).
- **source-verified** `cellM` is typed `1 | 5 | 10`, so 1 m is first-class and uses the same code
  path as the coarser sizes.
- **source-verified** `cellIndex = row*cols + col`, `chunkOfCell`, `cellOffsetInChunk` and
  `chunkPhase` are all derived from that geometry (:93-144).

## Gaps

- `ceil` on both axes means a 100.5 m × 100.5 m field allocates 101 × 101 cells (10201) for 10100 m²,
  so cell count can exceed `area/cellM²` by up to two rows plus two columns; the mask cell cap is
  checked against this inflated count.

## Fix

- Document the `ceil` rounding (or clamp edge cells), and make the cell cap check use the same
  geometry the invariant uses (it does) so the boundary is understood.
