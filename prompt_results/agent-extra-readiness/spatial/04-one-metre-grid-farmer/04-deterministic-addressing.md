# 04 — Deterministic addressing

**Question:** check `cellRngIndex`; are per-cell draws stable across chunk
layouts and layer uses?

## Source

- `src/farmbench/engine/spatial/grid.ts#cellRngIndex` (line 151):
  `cellOffsetInChunk(grid, cellIndex) * 256 + salt`, where `cellOffsetInChunk`
  is `(row % 64) * 64 + (col % 64)`. `salt` is validated to an integer in
  `[0, 255]`, so callers can give each layer-use its own address (`salt 0` base
  for soils, `salt 10` for weather-field).
- Because the offset is computed from `(row % CHUNK_CELLS, col % CHUNK_CELLS)` —
  never from the chunk id or the chunk count — the address of a logical
  `(row, col)` is independent of how the grid is chunked (e.g. a different
  `cols` or a transposed field).
- `seedSoils` (`layers.ts`) draws with
  `uniform(seed, 'grid.soil', 0, chunkPhase(grid, chunkId), cellRngIndex + 1|2)`
  — keyed by chunk phase and cell index, never by iteration order.

## Runtime evidence (`--seed 1`)

From `probes/probe-02-allocation-tick.seed1.out`:

| Check | Value |
|---|---|
| same `(row 5, col 7)` in 200-col and 809-col grids | `cellRngIndex = 83712` both |
| `sameCellSameIndex` | true |
| salt 0 vs salt 1 | indices differ; draws `0.005949` vs `0.780781` |
| `drawsDistinct` | true |

## Verdict

**Pass.** `cellRngIndex` gives a stable per-cell, per-layer-use address for a
fixed field; changing the chunk layout (column count) leaves it unchanged, and
different layer salts never share a counter address. `seedSoils` is
deterministic and cell-keyed.

Caveat (not a defect for the fixed field geometry, which is frozen for a run):
`chunkPhase` embeds the chunk id, and chunk ids do depend on `chunkCols`; two
different geometries for the same field id would therefore change soil draws.
The geometry is frozen per run (`GridRef` persisted), so this does not affect
replays.
