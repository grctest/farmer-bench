# Stage 6 - Bench codec check

Confirm the snapshot-delta module is a bench helper only, not the persistence path.

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `grid-delta-v1` vs `grid-chunk-delta-v1` |
| Registration/availability | `parallel/snapshot-delta.ts` |
| Handler | `encodeDelta` / `decodeDelta` / `computeDirtyChunks` |
| Engine mutation | none |
| Scheduler/Night caller | engine encode/decode (`grid-tick.ts:1487`, `:1581`); bench (`parallel-bench.ts:198-203`) |
| Persisted state/invariants | wrapped inside `GridChunkDelta.delta` |
| Observation/alert | none |
| Source symbol | `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta` (line 48) |
| Evidence class | source-verified |

## Trace

The premise is **not** confirmed: `snapshot-delta.ts` is not bench-only. `encodeDelta`/`decodeDelta` are the shared deterministic codec used inside the live `GridChunkDelta` path (`grid-tick.ts:1487`, `:1581`), and the bench script also imports them (`scripts/bench/parallel-bench.ts:31-34`). What *is* bench-only is `computeDirtyChunks`, which has no engine caller (only `parallel-bench.ts:198-201`) - but the engine does not need it, because dirty chunks come from `DirtyChunks`, not by diffing rasters.

Result: **functional** - one shared codec, correctly reused.
