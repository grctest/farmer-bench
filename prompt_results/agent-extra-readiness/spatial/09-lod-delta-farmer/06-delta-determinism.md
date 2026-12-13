# Stage 6 — Delta determinism

Question: drive `encodeDelta`; are bytes sorted and checksummed so coarsened deltas cannot drift between runs?

## What the source shows

- `encodeDelta` (`src/farmbench/engine/spatial/parallel/snapshot-delta.ts:48`) copies the dirty list, sorts ascending, concatenates chunk slices in that order, emits little-endian Float32 bytes (host `Float32Array` view), base64 via `Buffer` or `btoa`, and an FNV-1a checksum over the payload (`hashBytes`, `snapshot-delta.ts:127`). No timestamps or wall-clock input.
- `kind: 'grid-delta-v1'` records `cells`, `chunkCells`, sorted `dirtyChunks`, `payloadB64`, `checksum` (`snapshot-delta.ts:10-17`).
- Live caller: `encodeChunkSlices` inside `encodeGridChunkDelta` (`src/farmbench/engine/spatial/grid-tick.ts:1568-1583`), reached from `encodeFieldDelta` (`grid-tick.ts:1600`) and `encodeRecordFieldDelta` (`grid-tick.ts:1636`). The latter is called for every layer by `persistGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts:53-84`), which is fed by `snapshotSessionGrid` (`src/farmbench/runner/session-commit.ts:29-41`) on phase commits.

## Gaps

- The checksum covers only the packed float bytes. The header (`dirtyChunks`, `chunkCells`, `cells`) is unauthenticated: a tampered header with an intact payload passes `decodeDelta`'s checksum check.
- Sortedness is imposed on encode, but `decodeDelta` does not require the stored list to be sorted or unique.
- Determinism assumes a little-endian host; there is no byte-order assertion.
- `encodeDelta` does not validate chunk ids; a negative or oversized id yields a negative total and a `RangeError` from `new Float32Array(total)`.

## Verdict

**Determinism: PASS** for a fixed host and honest input (sorted, no clock, stable checksum). **Integrity of the record as a whole: partial** (payload-only checksum). Runtime byte-equality across runs was not re-probed under the batch rules.
