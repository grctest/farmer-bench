# Stage 4 — Delta encoding

## Question

Driving `encodeFieldDelta`, are dirty chunks sorted and the payload deterministic across replays?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 17) states that `encodeFieldDelta` "encodes field-level chunk deltas for replay." `lat.md/spatial-internals.md#Delta encoding` (lines 31–35) says dirty-chunk deltas encode only changed cells for snapshots and replay, with `computeDirtyChunks`, `encodeDelta`, and `decodeDelta` providing a deterministic codec (sorted ids, little-endian Float32 bytes, base64, FNV-1a). `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` (line 1000) and `#decodeFieldDelta` (line 1038) are the field-level wrappers.

## What works

- The underlying linear codec is sound in isolation: `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta:48` sorts ids ascending, packs LE Float32 bytes, base64-encodes, and checksums; `#decodeDelta:94` verifies the checksum before writing. `computeDirtyChunks:21` returns sorted ids.
- The field wrapper's *shape* is right: `GridChunkDelta` (`grid-tick.ts:986-997`) records sorted `gridChunks`, aligned `chunkLens`, and the codec `delta`. The probe never reached this output because encoding threw.

## What is broken or missing for an AI agent

- **`encodeFieldDelta` throws on a freshly allocated grid.** `.probe-s08-core.ts` called it on `F-001` (1620 cells, ~256 dirty chunks after alloc) and got `RangeError: length cannot be negative` from `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta:61`. Root cause: `encodeFieldDelta` packs **only dirty-chunk cells** into `packed` (`grid-tick.ts:1014-1024`) and then calls `encodeDelta(packed, packedIds, CHUNK_CELLS²)` with `packedIds = 0..n-1`. The codec interprets each id as a *full-grid linear offset* (`id * chunkCells`), so `curr.length - id * chunkCells` goes negative for compacted arrays. The dirty chunks therefore cannot be shown to be sorted or deterministic at runtime — the function never returns a payload.
- **Zero callers.** Repo-wide grep (`src/`, `tests/`, `scripts/`) finds `encodeFieldDelta`/`decodeFieldDelta` only at their definitions in `grid-tick.ts` (lines 984, 1000, 1038). A published helper that is both uncalled and broken is the exact "advisory seam" the persona lens treats as a finding, not a pass.
- No tool exposes delta encoding, and the public barrels do not export it (Stage 1), so an agent cannot even attempt it.

## Fix

1. Fix the wrapper/codec contract: either pass the **full** layer array plus the real dirty grid-chunk ids translated to linear ids to `encodeDelta`, or add a `encodePackedDelta` codec that takes a pre-packed array and chunk lengths (no `id * chunkCells` indexing). Preserve ascending order and LE/base64/FNV-1a determinism.
2. Wire `encodeFieldDelta` into `snapshotSessionGrid` (`src/farmbench/runner/session-commit.ts:21`) so a compact delta is persisted alongside (or instead of) the full raster record; add a tool that returns the delta checksum.
3. Add a regression test that `encodeFieldDelta` twice on the same world yields byte-identical records and that `decodeFieldDelta` reproduces the raster; correct `lat.md/spatial-realism.md#Grid truth` if the helper stays advisory.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1000`, `#decodeFieldDelta:1038`, `GridChunkDelta:986`; `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta:48` (line 61 arithmetic), `#decodeDelta:94`, `#computeDirtyChunks:21`; repo-wide grep showing no callers; `--seed 1` probe `.probe-s08-core.ts` field `delta.error: "RangeError: length cannot be negative"`.
