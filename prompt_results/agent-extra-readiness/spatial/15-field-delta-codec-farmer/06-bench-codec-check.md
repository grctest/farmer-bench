# Stage 6 — Bench codec check

Confirm the snapshot-delta module is a bench helper only, not the persistence path.

## What works

`src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta/#decodeDelta` is the **shared deterministic codec** used inside `GridChunkDelta.delta` (`grid-tick.ts:1181,1260`) — so it is not bench-only in the strict sense. Its standalone `computeDirtyChunks` has no live `src/` caller; only `scripts/bench/parallel-bench.ts:198-201` and tests call it. `lat.md/spatial-internals.md#Delta encoding` describes both roles.

## What is broken or missing for an AI agent

[runtime-probed] `bun scripts/bench/parallel-bench.ts` reported parity/determinism true; `encodeDelta([1,2,3,4],[0],4)` round-trips to `[1,2,3,4]` via `decodeDelta` in the harness. The suspected "replay uses one codec while tests exercise the other" seam is resolved: both paths end in `grid-delta-v1`.

## How to fix it

Update `lat.md/spatial-internals.md#Delta encoding` to state that `encodeDelta` is shared inside `grid-chunk-delta-v1` while `computeDirtyChunks` is bench-only; keep the bench callers as-is.

## Evidence

[source-verified] `grid-tick.ts:1132-1139,1153-1183,1259-1261`; `parallel-bench.ts:198-203`. [runtime-probed] bench + harness.
