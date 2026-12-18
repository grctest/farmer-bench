# Stage 6 — Cell addressing

**Question (prompt §3.6).** Do strip row/column ranges index the correct `row * cols + col` cells and
does the layer hash cover them?

## What works (source-verified)

- `closeNightChunks` walks each strip as `startRow + rowIndex`, `startCol + colIndex` and pushes
  `row * entry.field.grid.cols + col` into the per-zone cell list
  (`src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` :1364–1376, exact index at :1372).
  `zoneMean` uses the same linear index (`src/farmbench/engine/spatial/layers.ts#zoneMean` :257–266,
  `data[row * field.grid.cols + col]` at :264). This matches the documented authority
  (`lat.md/spatial-internals.md#Cell addressing and hashing` :21–23: linear index `row * cols + col`).
- Strip columns are `0..cols` (:684 in `zoneStripsForField`), so full-width bands cover every
  column of each allocated row. `zoneMean` additionally bounds-checks row/col against the grid
  (`:260`, `:263`), so a malformed strip cannot read out of bounds.
- The hashed raster covers the strip writes. `src/farmbench/engine/spatial/grid.ts#hashCells`
  (:283–343) folds Float32 raster bits in sorted chunk order (`:288–293`, `:323–341`). The live
  digest `src/farmbench/engine/spatial/grid-tick.ts#gridLiveChecksum` (:295–319) hashes all SoA
  layers, tick weights, running-day accumulators and `qDay` (`:305–311`); `refreshChecksum`
  (:813–820) updates the archive checksum over all layers after a Night close with closed cells
  (:1732). `src/farmbench/engine/spatial/io.ts#snapshotGrid` (:110) and restore (:183) use the
  same `hashCells`. So a strip-indexed zone write that lands in a raster changes the digest.

## What is broken / missing for the agent

- Addressing is correct for the **row-strip** layout only. The coverage path uses a separate
  synthesized square grid (`src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder`
  :930–978) and column slices (`#coverageColumnSlices` :985–1009); its cells are hashed through
  the same `DirtyChunks`/`hashCells` machinery but represent a different geometry. F1 again.
- The zone-index cache key (`grid-tick.ts#closeNightChunks` :1351–1355) is `id:acres`; a geometry
  or field-acre change with the same zone signature would reuse stale strip indices (F4).

## How to fix

Keep the `row * cols + col` walk, and fix F1 so coverage and quality derive from one geometry.
Extend the cache key as in F4.

**Docs:** `lat.md/spatial-internals.md#Cell addressing and hashing`,
`lat.md/spatial-realism.md#Grid truth` (:21–23).
**Runtime:** not re-probed.
