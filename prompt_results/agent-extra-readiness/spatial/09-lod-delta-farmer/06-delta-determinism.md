# 6 — Delta determinism

`encodeDelta` produces order-independent, checksummed bytes; the live grid-chunk variant adds authoritative edge lengths.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta:48-91` sorts dirty ids ascending, packs little-endian Float32 values, base64-encodes via `Buffer` (or `btoa` fallback), and sets `checksum = hashBytes(bytes)` (FNV-1a, `:127-134`). No timestamps or wall-clock input.
- `[PROBE]` Encoding `[0,6]` vs the reversed id list produced identical `payloadB64` and `checksum 23441a3e`; `decodeDelta(prev, delta)` restored `curr` bit-for-bit; `prev` was unmodified.
- `[SOURCE]` Live 2-D path: `grid-tick.ts#encodeChunkSlices:1160-1183` packs `cellsOfChunk` slices, records `chunkLens` from `chunkCellRange`, then calls `encodeDelta(packed, total === 0 ? [] : [0], total)` (`:1181`). `#encodeRecordFieldDelta:1217-1245` is used by `persistence/grid-snapshots.ts:73` for every layer (keys sorted at `:70-72`). `#decodeFieldDelta:1248-1279` calls `decodeDelta:1260` and validates each chunk's `chunkLens` against geometry before overlaying.
- `[PROBE]` The SQLite commit probe persisted 18 layer rows with `grid-chunk-delta-v1` records; `restoreGridSnapshotsForReplay` reapplied them successfully (verified in the prompt-08 probe).

**Works:** byte-deterministic, checksummed, edge-safe deltas on a real persisted path. **Broken for an agent:** no tool exposes the delta checksum, so it cannot compare two replays itself. **Fix:** include per-layer `delta.checksum` and `chunkLens` in `get_grid_status.snapshotLayers`.
