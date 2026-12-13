# Stage 4 — Field delta decode

Question: does replay restore a byte-identical raster without mutating the base, rejecting geometry mismatches?

## What the source shows

- `decodeFieldDelta(base, grid, record)` (`src/farmbench/engine/spatial/grid-tick.ts:1664-1705`) validates `base.length === record.cells === grid.cells`, requires `gridChunks.length === chunkLens.length`, decodes the inner payload into a scratch vector, copies the base (`new Float32Array(base)`) and overlays each chunk after re-deriving its geometry and checking `rows × cols === chunkLens[i]` (`grid-tick.ts:1684-1702`). The base is not mutated.
- The inner `decodeDelta` (`src/farmbench/engine/spatial/parallel/snapshot-delta.ts:94-124`) verifies `delta.cells` and the FNV payload checksum before use (`snapshot-delta.ts:109-110`).
- `restoreGridSnapshotsForReplay` then asserts `checksumV2` of the overlaid rasters (`src/farmbench/persistence/grid-snapshots.ts:243-256`, `163-200`).

## Gaps

- The header (`gridChunks`, `chunkLens`, `chunkCells`, inner `dirtyChunks`) is not covered by any checksum; only the payload bytes are.
- The decoded float count is never compared to the sum of `chunkLens`: a short payload zero-fills, a long one is ignored.
- `decodeDelta` neither requires `dirtyChunks` to be sorted/unique nor rejects out-of-range ids (out-of-range chunks silently write nothing).

## Verdict

**PASS for the normal round-trip** (geometry-mismatch rejection, base untouched, checksum of payload). **Partial for tamper/robustness:** header and payload length are trusted.
