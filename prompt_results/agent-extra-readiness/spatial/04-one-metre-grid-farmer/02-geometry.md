# Stage 2 — Geometry

**Question:** drive `createGridRef` for a 1 m field; do rows, cols and `CHUNK_CELLS` yield the expected
raster count?

## What works (source-verified)

- `src/farmbench/engine/spatial/grid.ts#gridGeometryFor` (:43–76) is the single geometry authority:
  `cols = max(1, ceil(widthM / cellM))`, `rows = max(1, ceil(heightM / cellM))`, `cells = rows * cols`,
  `chunkCols = ceil(cols / CHUNK_CELLS)`, `chunkRows = ceil(rows / CHUNK_CELLS)`, `chunks = chunkRows *
  chunkCols`. `CHUNK_CELLS = 64` (:10), so a chunk is a 64×64 block = up to 4,096 cells (confirmed by
  `#cellOffsetInChunk` :125–136 returning offsets 0..4095), not 64 cells total.
- `#createGridRef` (:79–90) returns the full geometry; it is reachable from a run through
  `src/farmbench/engine/spatial/layers.ts#allocFieldGrid` (:168) — live caller
  `grid-tick#ensureFieldGrid` (:768) — and through
  `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` (:975). So 1 m geometry is
  genuinely instantiated on a live run, not test-only.
- Concrete opening field (200 m × 809 m from `scenario.ts`:711–712, 40 acres per
  `catalog/parcels.ts#STARTING_LEASED_ACRES`:83):
  - 1 m: `cols = 200`, `rows = 809`, `cells = 161,800`; `chunkCols = 4`, `chunkRows = 13`,
    `chunks = 52`.
  - This matches `lat.md/spatial-internals.md#Cell addressing and hashing`, which states linear index
    `row * cols + col` and chunk-local offsets.
- `#cellIndex` (:93–105), `#chunkOfCell` (:108–122), `#chunkCellRange` (:163–185) and `#cellsOfChunk`
  (:188–199) give sorted, chunk-scoped iteration. `#DirtyChunks` (:205–273) tracks changed 64×64 chunks
  as a bitset; initial allocation marks all chunks dirty (`ensureFieldGrid`:776–777).

## What is broken / missing for an AI agent

- **`ceil` inflates cell count above area/cellM².** 200×809 m is exactly 161,800 m² but a 40-acre
  equivalent square side (402.3 m) rounds to 403×403 = 162,409 cells at 1 m. The cap can bind slightly
  before `acres * 4046.86 / cellM²`. This is prior finding F3 and is still present. It is low severity and
  documented behaviour (`gridGeometryFor` uses `ceil`), but an agent reasoning from acres may mispredict
  the cap boundary by ~0.4%.
- **`lat.md/spatial-internals.md#Cell addressing and hashing` calls them "64-cell chunks"** while the code
  is 64 cells per side (4,096 per chunk). The doc is ambiguous; an agent budgeting chunk work by 64 cells
  would under-estimate by 64×. `lat.md/spatial-realism.md#Grid truth` and `lat.md/tool-plumbing.md` do not
  correct this.

## How to fix

- State the chunk shape explicitly in `lat.md/spatial-internals.md#Cell addressing and hashing`
  ("64×64 cells = up to 4,096 cells/chunk").
- Either clamp edge cells to field area or publish a doc note that `ceil` rounding makes cell count an
  upper bound; expose it in `get_grid_status.lod.cells` (already done) so agents can use the authoritative
  count instead of recomputing.

## Evidence chain

`grid.ts#CHUNK_CELLS`/`#gridGeometryFor`/`#createGridRef` → `layers.ts#allocFieldGrid:168` →
`grid-tick.ts#ensureFieldGrid:768` → `scenario.ts:711-712`. **source-verified**.
