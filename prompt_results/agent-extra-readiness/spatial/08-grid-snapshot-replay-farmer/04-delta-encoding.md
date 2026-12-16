# Stage 4 — Delta encoding

Question: does `encodeFieldDelta` produce sorted dirty chunks and a deterministic payload across replays?

## What works

- **source-verified** `spatial/grid-tick.ts#encodeFieldDelta` produces `grid-chunk-delta-v1` with explicit `chunkLens` (authoritative on restore at 5/10 m edge chunks), and `decodeFieldDelta` restores them; `encodeRecordFieldDelta` is the per-layer record variant used by persistence.
- **source-verified** `persistence/grid-snapshots.ts#encodeAllLayerDeltas` sorts layer names before encoding (:75-83), and `persistGridSnapshots` serializes with `canonicalStringify` and stores a sha256 of it (:40-69), so the payload is deterministic and integrity-checked.
- **source-verified** `spatial/parallel/snapshot-delta.ts#computeDirtyChunks` sorts chunks ascending and flags a chunk on exact Float32 inequality, so a single changed cell dirties its chunk deterministically.

## Gaps

- The persisted record keeps full base rasters *plus* deltas for the dirty chunks, so the delta does not save space; it is redundant with the base it was computed from.
- Base64 + FNV-1a checksum inside the delta adds a second, weaker integrity layer beneath the sha256 record hash.

## Fix

- Persist only the deltas (with an allocation descriptor) instead of full rasters, or drop the redundant deltas.
