# Stage 4 — Delta encoding

`src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45` finds exact-Float32 changes; `#encodeDelta:48-91` sorts chunks and emits a base64 Float32 payload plus FNV checksum; `#decodeDelta:94-124` verifies the checksum before overlaying onto a copy of the base. `[SOURCE]`

## Live wire format

`src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1186-1210` wraps dirty *grid* chunks via `encodeChunkSlices:1160-1183`, which supplies explicit `chunkLens` because 5/10 m edge chunks are short. `encodeRecordFieldDelta:1217-1245` is the persisted variant used by `persistence/grid-snapshots.ts#persistGridSnapshots:35-64`; `decodeFieldDelta:1248-1279` is live in replay. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

`computeDirtyChunks(prev,curr,64)` on a changed ramp returned sorted ids `[0,6]`; `encodeDelta` was deterministic across calls and rejected a tampered checksum. `encodeFieldDelta` on the seeded field returned `gridChunks:2`, `chunkLens:2`, checksum `1508e0ae`, and `decodeFieldDelta` produced a 1,620-float raster.

## Verdict

PASS on determinism and round-trip; F3 notes that the two doc-named entry points (`encodeFieldDelta`, `computeDirtyChunks`) are bench/test-only, with the persisted path going through `encodeRecordFieldDelta`.
