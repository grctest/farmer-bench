# Stage 6 — Delta determinism

`src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta:48-91` sorts dirty chunk ids (`:53-55`), packs little-endian Float32 values in sorted order, base64-encodes them, and attaches an FNV-1a checksum (`:89`). `#decodeDelta:94-124` verifies the checksum before overlaying onto a copy of the base (base is not mutated). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

- `computeDirtyChunks(prev,curr,10)` with changes in chunks 1, 5, 9 → `[1,5,9]`, sorted and complete.
- Two `encodeDelta` calls produced identical `payloadB64` and checksum `23441a3e`; unsorted input `[9,1,5]` was normalized to `[1,5,9]`.
- `decodeDelta` round-tripped bit-identically, left clean chunks untouched, and rejected a tampered checksum.
- Live wrapper on the seeded field: `encodeFieldDelta` produced `gridChunks:2`, `chunkLens:2`, checksum `1508e0ae`; `decodeFieldDelta` returned a 1,620-float raster.

## Verdict

PASS — coarsened deltas cannot drift between runs at the codec level, and the wrapper supplies explicit `chunkLens` so 5/10 m edge chunks restore correctly.
