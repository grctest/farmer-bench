# 02 — Geometry

**Question:** drive `createGridRef` for a 1 m field; do rows, cols and
`CHUNK_CELLS` yield the expected raster count?

## Source

- `src/farmbench/engine/spatial/grid.ts#CHUNK_CELLS` = 64 (line 10).
- `gridGeometryFor(widthM, heightM, cellM)` (line 43): `cols = max(1, ceil(w/cellM))`,
  `rows = max(1, ceil(h/cellM))`, `cells = rows*cols`,
  `chunkCols = ceil(cols/64)`, `chunkRows = ceil(rows/64)`, `chunks = chunkCols*chunkRows`.
- `createGridRef` (line 79) is the single geometry constructor and calls
  `gridGeometryFor`; it throws on empty `fieldId`, non-positive dimensions, or a
  cell size other than 1/5/10.
- `buildGridRefForField` (`src/farmbench/engine/scenario.ts:495`) defaults to
  `cellM = 1` and stores the same geometry as `widthCells`/`heightCells`/`chunkCells`.

## Runtime evidence (`--seed 1`, F-001 = 200 m × 809 m)

From `probes/probe-01-orientation.seed1.out`:

| Quantity | Value |
|---|---|
| `field.widthM` × `field.lengthM` | 200 × 809 |
| `cols` / `rows` | 200 / 809 |
| `cells` | 161,800 |
| `chunkCols` / `chunkRows` | 4 / 13 |
| `chunks` | 52 |
| stored `gridRef` | `cellM: 1`, `widthCells: 200`, `heightCells: 809`, `chunkCells: 64` |
| `matchesExpected` | true |
| `storedMatchesGeometry` | true |

The allocated grid in `ensureFieldGrid`
(`src/farmbench/engine/spatial/grid-tick.ts:735`) reports `gridCells: 161,800`
and `gridChunks: 52` (probe 2), matching the geometry derived from `createGridRef`.

## Live callers of the geometry helpers

- `createGridRef`: `layers.ts#allocFieldGrid`, `grid-tick.ts#createGridRef` (record delta),
  `scheduler/work-orders.ts#coverageGridForOrder`.
- `gridGeometryFor`: `scenario.ts#buildGridRefForField`,
  `spatial/parallel/lod.ts`, `grid-tick.ts#ensureFieldGrid`.

## Verdict

**Pass.** At 1 m the geometry is exact: 200×809 field → 161,800 cells in 52
64×64 chunks, and the stored `gridRef` agrees with `createGridRef`. The same
function is the single source for allocation, LOD estimation and coverage masks.

One nuance: the coverage mask does **not** use this geometry — it synthesizes a
square from `order.acres` (`coverageGridForOrder`, see [06-coverage-cap.md](06-coverage-cap.md)).
