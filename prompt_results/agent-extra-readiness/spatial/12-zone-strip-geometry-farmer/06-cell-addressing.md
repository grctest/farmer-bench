# 6 — Cell addressing

Strip rows/cols index `row * cols + col` cells, and the raster digest covers them through `hashCells`.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:707-718` walks each strip's rows/cols and pushes `row * entry.field.grid.cols + col` into the zone's cell index list. `src/farmbench/engine/spatial/grid.ts#gridGeometryFor` derives `cols/rows/cells/chunks` from field metres and `cellM`; `#chunkOfCell`/`#cellOffsetInChunk` split the linear index; `#cellRngIndex` salts offsets (`:17-21` of `lat.md/spatial-internals.md#Cell addressing and hashing`).
- `[SOURCE]` `src/farmbench/engine/spatial/grid.ts#hashCells` folds chunk-ordered Float32 bits via FNV-1a with a hoisted `DataView`; `grid-tick.ts#refreshChecksum:451-458` and `#gridLiveChecksum:209-230` hash every raster after a zone pass/Night close. `io.ts#snapshotGrid:72-75` uses the same digest.
- `[PROBE]` On the 200-col grid, the 70/30 strips covered cell ranges `[0..566*200)` and `[566*200..809*200)` — contiguous, no overlap; the probe snapshot checksum `873589a8` was stable and tamper detection worked (prompt-08 probe). No direct per-cell address probe beyond the strip walk was performed.
- `[SOURCE]` `closeNightChunks` caches the per-zone index list by `zone.id:acres` signature (`:694-723`), so a geometry change rebuilds the exact list rather than reusing stale indices.

**Works:** addressing and hashing are canonical and consistent across tick, snapshot, and tool. **Broken for an agent:** the digest is a whole-raster value; no per-zone cell-count/digest is published in `get_grid_status`. **Fix:** publish `coveredCells = sum(strip.rows*cols)` and an optional per-zone `hashCells` digest in the tool payload.
