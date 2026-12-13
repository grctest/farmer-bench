# Stage 3 — Field delta encode

Question: does the live codec pack sorted dirty chunks with per-chunk lengths and a deterministic payload?

## What the source shows

- `GridChunkDelta` (`src/farmbench/engine/spatial/grid-tick.ts:1531-1552`) carries `kind: 'grid-chunk-delta-v1'`, `fieldId`, `layer`, `cells`, `cellsPerChunk`, sorted `gridChunks`, authoritative `chunkLens` and the inner `GridDelta`.
- `encodeChunkSlices` (`grid-tick.ts:1568-1583`) computes each chunk's real cell count with `chunkCellRange` (short edge chunks at 5/10 m), packs cells in `cellsOfChunk` order, and runs the shared codec over one logical chunk: `encodeDelta(packed, [0], total)` (or `[]` when empty).
- `encodeDelta` (`src/farmbench/engine/spatial/parallel/snapshot-delta.ts:48-91`) sorts chunk ids, concatenates slices in order, base64-encodes the little-endian Float32 bytes and appends an FNV-1a checksum. No clock, no timestamps.
- Dirty chunk order comes from `DirtyChunks.dirtyList()` (ascending), and `encodeDelta` sorts again defensively.

## Verdict

**PASS.** Sorted, length-explicit and deterministic for a fixed host and input. The only caveats are the unvalidated input ids and the payload-only checksum recorded in `04-field-delta-decode.md`.
