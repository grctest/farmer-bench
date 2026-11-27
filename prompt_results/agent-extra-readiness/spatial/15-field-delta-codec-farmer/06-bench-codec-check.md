# Stage 6 — Bench codec check

## Question

Confirm the snapshot-delta module is a bench helper only, not the persistence path.

## Intended contract (docs)

`lat.md/spatial-internals.md#Delta encoding:31-35` describes `src/farmbench/engine/spatial/parallel/snapshot-delta.ts` as the deterministic dirty-chunk codec for "snapshots and replay" and names `computeDirtyChunks`, `encodeDelta`, `decodeDelta`. The lens asks whether this is the shared codec used *inside* the field delta, or a separate bench-only path.

## What works

- `snapshot-delta.ts` is a correct, self-contained linear-offset codec: `computeDirtyChunks:21-45` returns sorted changed chunk ids; `encodeDelta:48-91` sorts ids, emits LE Float32 bytes in base64 with an FNV-1a checksum; `decodeDelta:94-124` verifies `delta.cells`, checksum, then restores base-out-of-place. Probe `p15-codec.ts` (`benchCodec`): `dirty [0,3,6,9]`, `checksum "02187e45"`, `deterministic: true`.
- It **is** the codec used *inside* `encodeFieldDelta`/`decodeFieldDelta` (`grid-tick.ts:1024` calls `encodeDelta`, `1050` calls `decodeDelta`), so the field record nests a `GridDelta` (`kind: 'grid-delta-v1'`). Probe `p15-codec2.ts`: `delta.kind` path yields `deltaDeclaredCells: 6480`, `deltaChunkCells: 4096`, nested checksum `335a74e6`.
- Unit tests (`tests/unit/parallel-determinism.test.ts:91-95`) and bench (`scripts/bench/parallel-bench.ts:192-197`) exercise it directly and pass.

## What is broken or missing for an AI agent

- **It is not the persistence codec.** Caller matrix (grep): `computeDirtyChunks` → only `snapshot-delta.ts` definition, `scripts/bench/parallel-bench.ts:192,195`, `tests/unit/parallel-determinism.test.ts:91`; `encodeDelta` → definition, `scripts/bench/parallel-bench.ts:196`, the same test:93, and `grid-tick.ts:1024`; `decodeDelta` → definition, bench:197, test:95, and `grid-tick.ts:1050`. No `src/farmbench/persistence/**` or `src/farmbench/runner/**` file calls any of them. Persistence writes full rasters via `io.ts#snapshotGrid` (stage 5).
- The only production-adjacent use is through `encodeFieldDelta`, which itself has zero live callers (stage 3). So the "shared deterministic codec" is shared between a bench script, a unit test, and two dead wrappers.
- The mismatch is structural: the field wrapper passes *compacted* arrays with pseudo-ids `[0..n-1]` into a codec that assumes *linear full-grid offsets* (`id * chunkCells`). This is the exact cause of the stage-3 corruption, so "reuse the bench codec" is not just unwired — it is semantically incompatible as written.
- An agent cannot observe a `GridDelta` checksum through any tool; `get_grid_status` exposes only the full-raster checksum (stage 1).

## Fix

1. Keep `snapshot-delta.ts` as the canonical byte format, but add a compact-slice encode/decode entry point (stage-3 fix) and make `encodeFieldDelta`/`decodeFieldDelta` use it; document which entry point persistence uses.
2. Wire the field codec into the live write/restore path (stages 5/7) so the bench codec reaches production through the intended wrapper rather than being bypassed.
3. Update `lat.md/spatial-internals.md#Delta encoding` to state explicitly that the module is a byte-format library, that the persistence record kind is `grid-chunk-delta-v1`, and which wrapper is live (or amend if it stays advisory).

## Evidence citations

`src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45`, `#encodeDelta:48-91`, `#decodeDelta:94-124`; `src/farmbench/engine/spatial/grid-tick.ts:98-99,1024,1050`; `scripts/bench/parallel-bench.ts:192-197`; `tests/unit/parallel-determinism.test.ts:91-95`; probe `p15-codec.ts` (`benchCodec`), `p15-codec2.ts` (`determinism`); `lat.md/spatial-internals.md#Delta encoding:31-35`.
