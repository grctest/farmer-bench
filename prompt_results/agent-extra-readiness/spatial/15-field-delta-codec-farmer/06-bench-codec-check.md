# Stage 6 — Bench codec check

**Question (prompt §3.6):** confirm the snapshot-delta module is a bench helper only,
not the persistence path.

## Docs consulted

- `lat.md/spatial-internals.md#Delta encoding` — `computeDirtyChunks` finds changes,
  `encodeDelta` serializes, `decodeDelta` restores; `grid-chunk-delta-v1` is the
  phase-snapshot variant.
- `lat.md/spatial-internals.md#Shards and reference close` — threaded fan-out lives
  in `scripts/bench/parallel-workers.ts`, not in `engine/`.
- `lat.md/testing.md#Determinism and parallelism` — codec/determinism tests.

## What works

- The low-level codec in `src/farmbench/engine/spatial/parallel/snapshot-delta.ts`
  is **shared, not bench-only**: `encodeDelta:78-118` is called inside
  `grid-tick.ts#encodeChunkSlices:2080`, and `decodeDelta:121-182` inside
  `grid-tick.ts#decodeFieldDelta:2203`. So the inner `grid-delta-v1` bytes are the
  deterministic core of the persisted `grid-chunk-delta-v1` record. This is the
  precise sense in which "the same codec" is used.
- The truly bench-only pieces are:
  - `scripts/bench/parallel-bench.ts:31-33,198-203` — calls
    `computeDirtyChunks`/`encodeDelta`/`decodeDelta` for throughput measurement;
  - `scripts/bench/parallel-workers.ts` — the threaded fan-out (engine stays free
    of `node:`/`bun:` imports).
- `GridDelta` (`grid-delta-v1`) is never stored as a standalone persistence record:
  `persistGridSnapshots` wraps it in `GridChunkDelta` (`grid-chunk-delta-v1`).

## What is broken or missing

- **`computeDirtyChunks` is bench/test-only (L1).** Its callers are
  `tests/unit/parallel-determinism.test.ts:91,101`,
  `tests/unit/engine/grid-audit-fixes.test.ts:50,563`, and
  `scripts/bench/parallel-bench.ts:31,198,201` — no `src/` caller. Yet
  `lat.md/spatial-internals.md:49-51` introduces it as part of how snapshot/replay
  dirty chunks are found. An agent reading the docs may believe this helper is
  live and observable; it is not.
- The answer to the prompt's "is this the shared deterministic codec or a separate
  bench-only path?" is therefore **mixed**, and the docs do not make the split
  clear: `encodeDelta`/`decodeDelta` are the shared core; `computeDirtyChunks` and
  the bench script are not on the replay path.

## Fix

- Document the split explicitly in `lat.md/spatial-internals.md#Delta encoding`:
  "`encodeDelta`/`decodeDelta` are the shared byte codec used by field deltas;
  `computeDirtyChunks` and `scripts/bench/parallel-bench.ts` are bench/test-only."
- Then either give `computeDirtyChunks` a live caller in `encodeRecordFieldDelta` or
  remove the helper and its doc claim (L1).

**Evidence label:** source-verified + committed-artifact.
