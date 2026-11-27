# Stage 2 — Geometry

Question: drive `createGridRef` for a 1 m field — do rows, cols and `CHUNK_CELLS` yield the expected raster count?

## Source-verified geometry

`src/farmbench/engine/spatial/grid.ts#gridGeometryFor:60-82` validates positive finite metres and `cellM ∈ {1,5,10}`, then `cols = ceil(widthM/cellM)`, `rows = ceil(heightM/cellM)`, `cells = rows*cols`, `chunkCols = ceil(cols/CHUNK_CELLS)`, `chunkRows = ceil(rows/CHUNK_CELLS)`, `chunks = chunkRows*chunkCols`. `CHUNK_CELLS = 64` (`:16`), `createGridRef:85-96` returns the geometry in the ref. `lat.md/spatial-internals.md#Cell addressing and hashing` calls this the single geometry authority.

## Runtime probe [runtime-probed]

`pure.ts`, 200×809 m:

| cellM | cols × rows | cells | chunks |
|---|---|---|---|
| 1 | 200 × 809 | **161,800** | 52 |
| 10 | 20 × 81 | 1,620 | 2 |

`chunkOfCell(grid1m, 123) = 1`; `cellRngIndex` salts verified at stage 4.

## Verdict

**Works.** Geometry is deterministic and shared by allocation, LOD estimates, coverage masks and persistence (`layers.ts:104`, `parallel/lod.ts`, `work-orders.ts:801`, `io.ts`). No cell-count rounding mismatch remains: `ensureFieldGrid:390-403` now uses `gridGeometryFor(...).cells` for its identity guard, so the earlier "reallocates every tick" defect is stale.

## Fix

No logic change. Add a test asserting `cells === ceil(w/m) * ceil(h/m)` and `chunks === ceil(cols/64) * ceil(rows/64)` for 1/5/10 m.
