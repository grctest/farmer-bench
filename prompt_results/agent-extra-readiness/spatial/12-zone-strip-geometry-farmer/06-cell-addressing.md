# 06 — Cell addressing and hashing: strips index the right cells and the hash covers them

## Intent

`lat.md/spatial-internals.md#Cell addressing and hashing` says a cell's linear
index is `row * cols + col`; `chunkOfCell` and `cellOffsetInChunk` split it;
`hashCells` is FNV-1a over little-endian Float32 bits in sorted chunk order, and
a cell draw is canonical and chunk-layout independent. The brief asks whether
strip row/column ranges index the correct `row * cols + col` cells and whether
the layer hash covers them.

## Source trace

- `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` (1367–1378)
  walks each strip with
  `cells.push(row * entry.field.grid.cols + col)` for
  `row in [startRow, startRow + rows)` and
  `col in [startCol, startCol + cols)`.
- `src/farmbench/engine/spatial/grid-tick.ts#applyZoneCommitDeltas` (525–555)
  writes nutrient/pH/OM/spray deltas to those same strip cells using
  `(strip.startRow + rowOffset) * grid.cols + strip.startCol + colOffset`.
- `src/farmbench/engine/spatial/layers.ts#zoneMean` (255–268) iterates strip
  rows/cols, bounds-checks against `grid.rows`/`grid.cols`, and accumulates
  `data[row * field.grid.cols + col]`.
- `src/farmbench/engine/spatial/grid.ts#hashCells` (283–340) walks all chunks
  (or a sorted `chunkIds` subset) and mixes every cell of every supplied layer
  as little-endian Float32 words.
- `src/farmbench/engine/spatial/grid-tick.ts#refreshChecksum` (820–828) hashes
  all `LAYER_NAMES` of the entry with `hashCells`; it is invoked after a Night
  close when `closed.closed > 0` (1740), i.e. after dirty chunks were closed and
  `qDay`/accumulators were updated. `gridLiveChecksum` (296–327) hashes the
  live rasters, weights and accumulators on demand.
- `src/farmbench/engine/spatial/io.ts#snapshotGrid`/`restoreGrid` reuse
  `hashCells` for the persisted checksum and verify it on restore.

## Probe evidence

`probes/probe-02-strip-geometry.seed1.ts` / `.out`:

- Filled a 100×10 layer with `row * 100 + col`; the first 9-row strip's
  `zoneMean` is `449.5`, identical to a direct mean over the computed cell
  indices (`matchesDirect: true`); the last cell in that strip is index `899`.
- `zoneMean` over an empty strip = `1`.
- `hashCells` before/after changing one strip cell (index `0`):
  `9fa62ea8` → `a723cb1e` (`changesWhenStripCellChanges: true`).

`probes/probe-04-live-caller-and-evidence.seed1.ts` / `.out` shows the live
Night close producing `state.gridQuality` and the tool's `strips` matching the
`row * cols + col` geometry.

## What works

- Strip ranges map to the documented row-major cell index on both the rollup
  and zone-commit paths.
- The archive checksum is computed over the whole raster (not a stale subset),
  so strip cells, headland and accumulators are all covered by the digest.
- `hashCells` is deterministic across chunk ordering (sorted chunk list, hoisted
  DataView), matching the documented parity contract.
- `zoneMean` bounds-checks every row/col, so a degenerate strip cannot read out
  of range.

## What is broken or missing

- **F-04 (Low) — `zoneIndexCache` signature gap.** `closeNightChunks` caches the
  per-zone cell index lists in `entry.zoneIndexCacheKey` / `zoneIndexCache`
  (1358–1386). The key is
  `zones.map(zone => `${zone.id}:${zone.acres}`).join('|')`; it does not include
  `fieldAcres`, `grid.rows` or `grid.cols`. A fresh entry is created if the grid
  is reallocated, so geometry changes normally reset the cache, but an in-place
  change to `field.acres` with an unchanged zone list (or a geometry change that
  preserves cell count) would reuse stale cell indices. This is a low-probability
  coherence risk, not a demonstrated live failure.
- `refreshChecksum` is intentionally not called on M/A/E ticks (comment at
  1860–1865); an agent that reads `liveGrid.checksum` mid-day sees the last
  Night or allocation digest while `liveChecksum` is current. `get_grid_status`
  exposes both (`checksum` and `liveChecksum`), so the distinction is observable
  but not documented in `tool-plumbing.md`.
- The `zoneIndexCache` cache is not invalidated by `resetGridTickStore`? It is
  per-entry and entries are discarded; `restoreFieldGrid` resets it to `null`
  (2040–2041), so restore is safe.

## Fix

- Include `fieldAcres`, `grid.rows` and `grid.cols` in `zoneIndexCacheKey`
  (e.g. `${fieldAcres}:${rows}:${cols}:${zoneKey}`) or clear the cache in any
  path that mutates `field.acres`.
- Add a regression test that changes `field.acres` on a live entry and asserts
  the zone cell lists are recomputed rather than reused.
- Document in `tool-plumbing.md` that `liveGrid.checksum` is the last
  Night-close/alloc archive digest while `liveGrid.liveChecksum` is the live
  byte digest.
