# Stage 3 — Field delta encode

Question: does the live codec pack sorted dirty chunks with per-chunk lengths and a deterministic payload?

## What works

- **source-verified** `grid-tick.ts#encodeFieldDelta`/`encodeChunkSlices` (:1950-2000) pack each dirty chunk's cells into one vector in ascending chunk order, compute `chunkLens` from `chunkCellRange` (authoritative for short 5/10 m edge chunks), and call the shared `encodeDelta(packed, [0], total)`.
- **source-verified** `snapshot-delta.ts#encodeDelta` produces a `grid-delta-v1` record with base64 little-endian Float32 payload and an FNV-1a checksum; no timestamps or wall clock, so the bytes are deterministic.
- **source-verified** `encodeRecordFieldDelta` is the per-layer variant used by persistence (`grid-snapshots.ts#encodeAllLayerDeltas`, sorted layer names).

## Gaps

- The payload is deterministic only if the dirty chunk list is; `dirtyList()` sorts, so it is.

## Fix

None.
