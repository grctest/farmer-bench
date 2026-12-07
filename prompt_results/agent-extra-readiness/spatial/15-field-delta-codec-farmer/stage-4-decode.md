# Stage 4 - Field delta decode

Does replay restore a byte-identical raster without mutating the base, rejecting geometry mismatches?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `GridChunkDelta` |
| Registration/availability | exported from grid-tick |
| Handler | `decodeFieldDelta` -> `decodeDelta` |
| Engine mutation | writes into a copy only |
| Scheduler/Night caller | `restoreGridSnapshotsForReplay` |
| Persisted state/invariants | checksum verified before overlay |
| Observation/alert | throws `RangeError` on mismatch |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta` (line 1569); `snapshot-delta.ts#decodeDelta` (line 94) |
| Evidence class | source-verified |

## Trace

`decodeFieldDelta` first checks `base.length === record.cells === grid.cells`, then `gridChunks.length === chunkLens.length` (`grid-tick.ts:1574-1579`). It decodes the packed payload with `decodeDelta`, which verifies the FNV checksum and throws on mismatch (`snapshot-delta.ts:109-110`). It then walks chunks, recomputing `chunkCellRange` and throwing `delta chunk geometry mismatch` if the stored lens disagree (`grid-tick.ts:1591-1594`), writing into `out = new Float32Array(base)` so the base is untouched (`grid-tick.ts:1582`).

Result: **functional**.
