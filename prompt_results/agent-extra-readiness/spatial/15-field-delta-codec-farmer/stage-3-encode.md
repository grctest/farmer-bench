# Stage 3 - Field delta encode

Does the live codec pack sorted dirty chunks with per-chunk lengths and a deterministic payload?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `GridChunkDelta` (`grid-chunk-delta-v1`) |
| Registration/availability | exported from grid-tick |
| Handler | `encodeChunkSlices` -> `encodeDelta` |
| Engine mutation | none |
| Scheduler/Night caller | `persistGridSnapshots` (record form) |
| Persisted state/invariants | no timestamps, no wall clock |
| Observation/alert | `delta.checksum` surfaced by tool |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#encodeChunkSlices` (line 1466), `#encodeGridChunkDelta` (line 1492); `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta` (line 48) |
| Evidence class | source-verified |

## Trace

`encodeChunkSlices` maps each sorted grid chunk to `rows*cols` (short edge chunks included), packs cell values in `cellsOfChunk` order into one `Float32Array`, and calls `encodeDelta(packed, [0], total)` (`grid-tick.ts:1474-1488`). `encodeDelta` sorts chunks, writes little-endian Float32 bytes, base64-encodes (Buffer or btoa), and computes an FNV-1a checksum (`snapshot-delta.ts:48-91`). `chunkLens` is authoritative geometry on restore. Encoding is deterministic.

Result: **functional**.
