# Stage 3 — Field delta encode

## Question

Does the live codec pack sorted dirty chunks with per-chunk lengths and a deterministic payload?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth:17` names `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` as the encoder of "field-level chunk deltas for replay". `lat.md/spatial-internals.md#Delta encoding:31-35` says dirty-chunk deltas encode only changed cells via a deterministic codec (`computeDirtyChunks`/`encodeDelta`/`decodeDelta`: sorted ids, LE Float32 bytes, base64, FNV-1a). `grid-tick.ts#GridChunkDelta:986-997` defines the `grid-chunk-delta-v1` record with `gridChunks`, aligned `chunkLens`, and a nested `GridDelta`.

## What works

- The record **shape** is right: `encodeFieldDelta` (`grid-tick.ts:1000-1035`) reads `entry.dirty.dirtyList()` (sorted), computes per-chunk `chunkLens` via `chunkCellRange`, packs cells in `cellsOfChunk` order, and returns `kind: 'grid-chunk-delta-v1'` with `fieldId`, `layer`, `cells`, `cellsPerChunk`, `gridChunks`, `chunkLens`, `delta`.
- The payload is **deterministic**: `--seed 1` probe (`p15-codec2.ts`) called it twice on the same world; `payloadEqual: true`, `checksumEqual: true`, `checksum: "335a74e6"`. With `cellM 5`, `gridChunks [0,1,2]`, `chunkLens [2560,2560,1360]`.

## What is broken or missing for an AI agent

**The encoder is broken at every default LOD.** Root cause: it packs *only dirty-chunk cells* into a compact `packed` array (`grid-tick.ts:1014-1022`), then calls `encodeDelta(packed, packedIds = [0..n-1], cellsPerChunk = 4096)` at line 1024. `encodeDelta` (`snapshot-delta.ts:48-91`) treats each id as a **full-grid linear offset**: its `total` reduce at lines 56-60 uses `Math.min(chunkCells, curr.length - chunkId * chunkCells)`, and its copy loop at 63-68 reads `packed[chunkId*4096 .. (chunkId+1)*4096]`. That contract is incompatible with a compacted array.

`--seed 1` LOD matrix (`p15-throw.ts`):

| LOD | grid chunks | Result |
|---|---|---|
| `cellM 1` | 52 | `RangeError: length cannot be negative` (offset exceeds `packed.length`, reduce goes negative) |
| `cellM 5` | 3 | **Silent data loss**: returns a record whose codec payload contains 4768 floats but declares 6480 cells |
| `cellM 10` | 2 | `RangeError: length cannot be negative` (second chunk starts past the end) |

For `cellM 5`, probe `p15-codec2.ts` shows `decodeFieldDelta` restoring only **4768 exact cells and 1712 wrong** (first wrong at index 4768: expected `139.45`, got `0`) — the tail of the last chunk is zeros because `encodeDelta`'s reduce computed `4096 + 2384 - 1712 = 4768` floats. No exception is raised, so a caller would believe the delta is valid.

- **Zero live callers.** Repo-wide grep: `encodeFieldDelta` appears only at its definition (`grid-tick.ts:1000`), in the doc comment (984), and in `tests/unit/engine/grid-tick-wiring.test.ts:45,430,751`. No `src/`, `scripts/`, CLI or tool path calls it. The documented "for replay" encoder is dead.
- The unit suite's one passing test (`grid-tick-wiring.test.ts:416-446`) clears all dirty bits and marks **only chunk 0** on a 128×64 grid (2 full chunks), where the linear-offset assumption happens to hold — a blind spot that hides both the throw and the truncation.

## Fix

1. Add a compact-slice codec to `snapshot-delta.ts`, e.g. `encodePackedDelta(packed: Float32Array, ids: readonly number[], lens: readonly number[])` / `decodePackedDelta`, that serializes sequentially with per-chunk lengths and does **not** use `id * chunkCells` offsets. Keep `encodeDelta`/`decodeDelta` for the bench's genuine linear-offset case.
2. Change `encodeFieldDelta:1024` to call the new compact codec with `gridChunks` and `chunkLens`, and change `decodeFieldDelta:1050` to its matching decoder.
3. Wire the fixed helper into `snapshotSessionGrid` (stage 5/7 fix) and add a `--seed 1` regression asserting (a) multiple dirty chunks, (b) `decoded` equals the live raster for every chunk cell, (c) identical payloads across two calls, at `cellM 1/5/10`.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#GridChunkDelta:986-997`, `#encodeFieldDelta:1000-1035`; `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta:48-91` (arithmetic at 56-60, copy at 63-68); `tests/unit/engine/grid-tick-wiring.test.ts:416-446`; probes `p15-codec.ts`, `p15-codec2.ts`, `p15-throw.ts`; `lat.md/spatial-realism.md#Grid truth:17`; `lat.md/spatial-internals.md#Delta encoding:31-35`.
