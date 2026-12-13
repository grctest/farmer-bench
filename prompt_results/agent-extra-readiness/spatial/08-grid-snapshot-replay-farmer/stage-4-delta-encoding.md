# Stage 4 — Delta encoding

Question: drive `encodeFieldDelta`; are dirty chunks sorted and the payload deterministic across replays?

## Source evidence

- `encodeFieldDelta(seed, fieldId, layer, world?)` (`grid-tick.ts:1613-1631`) reads the live entry, takes `entry.dirty.dirtyList()` and calls `encodeGridChunkDelta`.
- `DirtyChunks.dirtyList()` returns chunk ids in ascending order (`grid.ts#DirtyChunks`, bitset iteration), so `gridChunks` is sorted.
- `encodeChunkSlices` (`grid-tick.ts:1570-1595`) packs each chunk's cells in `cellsOfChunk` order into one Float32 vector and runs the shared `encodeDelta` (sorted, little-endian Float32 bytes, base64, FNV-1a checksum).
- `chunkLens` records each chunk's true cell count, so short edge chunks at 5/10 m restore exactly.
- `encodeRecordFieldDelta` (`grid-tick.ts:1636-1662`) does the same from a persisted record's `dirtyBits`, used by the persistence layer.

No timestamps, no wall clock, no unordered iteration → the payload is deterministic for the same raster and dirty set.

## What is missing

- `GridDelta` carries a checksum but the field-level wrapper (`GridChunkDelta`) has no separate checksum for `chunkLens`/`gridChunks`; a corrupted chunk list is caught only by geometry validation on decode (`decodeFieldDelta`: `range.rows * range.cols !== expected` throws).
- The persisted record keeps the full base raster *and* the dirty-chunk deltas, so dirty data is stored twice (see stage 5).

## Assessment

Encoding is sorted and deterministic. Correct by inspection; not probed.

Runtime behavior: **not re-probed**.
