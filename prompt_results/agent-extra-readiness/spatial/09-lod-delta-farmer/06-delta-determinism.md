# Stage 6 — Delta determinism

## Question

Driving `encodeDelta`, are bytes sorted and checksummed so coarsened deltas cannot drift between runs?

## Intended contract (docs)

`lat.md/spatial-internals.md#Delta encoding:31-35` names `encodeDelta` as the deterministic serializer: "chunks sorted ascending, raw little-endian Float32 bytes, base64 payload, FNV-1a checksum. No timestamps, no wall-clock" (`snapshot-delta.ts:1-8`). `grid-tick.ts#encodeFieldDelta:978-1035` wraps it for per-field grid chunks.

## What works

- The linear codec fully satisfies the documented determinism contract: probe `s09-delta-codec.json` shows `dirtyChunksSorted: true`, `checksum: 'ef39b997'` (8-hex FNV-1a), `payloadB64Length: 160`, `deterministicAcrossCalls: true`, and `unsortedInputStillSorted: true` when fed ids `[9,1,5]` — it sorts them to `[1,5,9]` before packing. Packing is little-endian Float32 via the typed-array buffer and base64 via `Buffer` (Bun) with a `btoa` fallback (`snapshot-delta.ts:69-82`), so byte order and encoding are platform-stable.
- The checksum is computed over the packed bytes (`:89`, `:127-134`) and verified before decode (`:109-110`), giving a tamper-evident record.

## What is broken or missing for an AI agent

- **The field-level wrapper throws and has no caller.** `encodeFieldDelta` packs *only* dirty-chunk cells into a compact `Float32Array` (`grid-tick.ts:1014-1024`) then calls `encodeDelta(packed, packedIds = [0..n-1], CHUNK_CELLS² = 4096)`. The codec treats each id as a full-grid linear offset (`id * 4096`), so `curr.length - id * 4096` goes negative (`snapshot-delta.ts:58`). Reproduced with `--seed 1` on a freshly allocated `F-001` grid: `encodeFieldDelta → RangeError: length cannot be negative`. Caller matrix confirms `encodeFieldDelta`/`decodeFieldDelta` appear only at their definitions in `src/` and in `tests/unit/engine/grid-tick-wiring.test.ts:430,434` — no production replay path uses them.
- **The live persistence path uses full rasters, not deltas.** `session-commit.ts#snapshotSessionGrid:21-35` calls `snapshotFieldGrid`, which stores every layer in full (`grid-tick.ts:914-927`); the compact deterministic delta is never produced at commit. Determinism of *coarsened deltas between runs* is therefore a property of an unused codec, not of the shipped replay path.
- **No agent-visible surface.** No tool or public barrel exports `encodeDelta`/`GridDelta` (grep of `src/farmbench/public/**` and `api-manifest.json` found none), so an agent cannot inspect or emit a delta through its tool calls.

## Fix

1. Fix the wrapper/codec contract: add `encodePackedDelta(packed: Float32Array, chunkLens: number[])` that does not use `id * chunkCells` indexing, or pass the **full** layer array plus translated linear dirty ids to `encodeDelta`. Preserve ascending order, LE Float32, base64, and FNV-1a.
2. Wire the corrected wrapper into `src/farmbench/runner/session-commit.ts#snapshotSessionGrid` so a checksummed delta is emitted beside (or instead of) the full raster, and expose its checksum through `get_grid_status`.
3. Add a regression test that `encodeFieldDelta` twice on the same world produces byte-identical records and that `decodeFieldDelta` reproduces the raster; correct `lat.md/spatial-realism.md#Grid truth` if the helper stays advisory.

## Evidence citations

`src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta:48-91` (line 58 arithmetic), `#hashBytes:127-134`; `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1000-1035` (line 1024), `#decodeFieldDelta:1038-1069`; `src/farmbench/runner/session-commit.ts:12,28`; `--seed 1` probe `s09-delta-codec.json` and `probes/s09-caller-matrix.txt`.
