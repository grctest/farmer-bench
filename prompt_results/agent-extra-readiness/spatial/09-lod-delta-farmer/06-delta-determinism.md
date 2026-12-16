# Stage 6 — Delta determinism

Question: are `encodeDelta` bytes sorted and checksummed so coarsened deltas cannot drift between runs?

## What works

- **source-verified** `snapshot-delta.ts#encodeDelta` serializes a `grid-delta-v1` record: chunk ids sorted ascending, little-endian Float32 payload in base64, and an FNV-1a checksum; no timestamps or wall-clock input, so the bytes are deterministic.
- **source-verified** the grid-tick wrapper `encodeChunkSlices`/`encodeFieldDelta` (`grid-tick.ts:1950-2000`) packs dirty chunk slices into one vector with explicit `chunkLens` and calls the shared codec, so edge chunks at 5/10 m do not under/overflow.
- **source-verified** `encodeAllLayerDeltas` sorts layer names (`grid-snapshots.ts:72-83`) and the persisted JSON is canonical with a sha256 hash.
- **source-verified** `decodeDelta` verifies the checksum before overlaying onto a copy of the base.

## Gaps

- The in-record FNV checksum is weaker than the surrounding sha256 record hash, and `Buffer`/`btoa` selection depends on the runtime (documented to work in both).
- The codec is only exercised on the persisted path through `decodeFieldDelta`; `encodeDelta` direct callers are the grid-tick wrappers and tests.

## Fix

- None for determinism; keep the payload free of runtime-dependent fields (it is).
