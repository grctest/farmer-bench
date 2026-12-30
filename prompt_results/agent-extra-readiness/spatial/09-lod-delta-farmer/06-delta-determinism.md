# 6. Delta determinism — sorted bytes and checksummed deltas

## What the design says

`lat.md/spatial-internals.md#Delta encoding`: `encodeDelta` serializes dirty-chunk slices to a deterministic `grid-delta-v1` record — chunks sorted ascending, raw little-endian Float32 payload base64, FNV-1a payload checksum plus a `checksumV2` over chunk ids/geometry — with no timestamps or wall-clock input. Phase snapshots use `grid-chunk-delta-v1` via `encodeFieldDelta` with explicit `chunkLens`.

## Source check

- `snapshot-delta.ts#encodeDelta` sorts/validates chunk ids (`sortedChunkIds` rejects out-of-range and duplicates), packs short edge chunks via `packedCells`, encodes a Little-endian `Float32Array` payload, and computes `checksum` over bytes and `checksumV2` over `cells|chunkCells|dirtyChunks|` + bytes.
- The payload is always a `Float32Array` view of a fresh buffer; no wall-clock or object iteration order enters the record.
- `grid-tick.ts#encodeChunkSlices` packs 2-D grid chunks into one logical chunk before calling `encodeDelta`, carrying explicit `chunkLens` because 5/10 m edge chunks are short.
- `persistence/grid-snapshots.ts#persistGridSnapshots` encodes every layer via `encodeRecordFieldDelta` and stores a record hash; `readLatestGridSnapshots` re-verifies that hash.

## Probe evidence (seed 1)

`probe-04-dirty-delta.seed1.ts`:

- Two calls to `encodeDelta(curr, dirty, 8)` (one with the dirty list reversed) produce canonical-identical records (`deterministicForSameInput=true`), `dirtyChunks=[0,2,4]`, payload 96 bytes, `checksum=c56c0925`, `checksumV2=972ab801`.
- `decodeDelta` rejects unsorted ids (`"delta chunk ids must be sorted ascending"`), tampered `checksumV2` (`"delta checksumV2 mismatch"`), missing `checksumV2` (`"delta checksumV2 is required"`) and a mis-sized payload (`"delta payload length does not match its chunks"`).
- Live `encodeFieldDelta` on the dispatcher session yields `kind="grid-chunk-delta-v1"` with `gridChunks` ascending over 52 chunks and `chunkLens` aligned.

## Works

- Deterministic byte record with no clock/timestamp field.
- Sorting and duplicate/range validation happen at both encode and decode.
- ChecksumV2 is mandatory on decode; tampering is rejected.
- The 2-D grid-chunk variant keeps short edge chunks explicit and restorable.

## Defects

- **F-08 (low) `encodeDelta`/`decodeDelta` are not directly reachable through the public tool surface.** They are live only via grid-tick's codec and the persistence/replay CLI; an agent cannot request a delta or inspect a delta checksum for a field except through `get_grid_status` (`snapshotLayers[].deltaChecksum`) after a persisted snapshot exists.
- **F-03 leftover:** the docs' "chunks are sorted" claim is satisfied; the named `computeDirtyChunks` (not `encodeDelta`) is the helper with no live caller (see `05-dirty-chunks.md`).

## Fix directions

1. Surface `encodeDelta` determinism to agents by exposing the delta checksum (already present as `snapshotLayers[].deltaChecksum` in `get_grid_status`) and mention it in tool docs.
2. If agents are expected to reconstruct/replay a field, add a read-only `get_grid_delta`-style tool that returns the delta record and its checksum.

## Evidence

- `probes/probe-04-dirty-delta.seed1.ts` / `.out`
- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta`, `#decodeDelta`
- `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta`, `#encodeRecordFieldDelta`, `#decodeFieldDelta`
- `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots`, `#readLatestGridSnapshots`
