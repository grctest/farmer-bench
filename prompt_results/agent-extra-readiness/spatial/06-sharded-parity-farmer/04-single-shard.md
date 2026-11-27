# Stage 4 — Single shard

## Question

Does `nightCloseShardedInline` hard-code one shard, leaving a multi-worker parity claim untested in the named harness?

## Observed result

`pool.ts#nightCloseShardedInline:67` calls `planGridShards(fieldId, raster.length, 1)` and line 79 calls `planHerdShards(herdId, input.herd.length, 1)`. The shard-count literal `1` appears in both loops, and the function takes a single `input` argument (`probe arity.nightCloseShardedInline: 1`). Its result always reports `{workers: 1, fallback: false}` (probe `sharded.meta`). There is no parameter through which a caller can request 2/4/8 shards.

The only real multi-worker path is operator-bench code: `scripts/bench/parallel-workers.ts#nightCloseParallel:34-42` dispatches `workers === 0 → nightCloseSync`, `workers === 1 → nightCloseShardedInline`, `workers >= 2 → one Worker per shard`, and passes `workers` to `planGridShards`/`planHerdShards` at lines 50/64.

Bench probe (`bun scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --workers 0,1,2,4`): `determinism 0/1/2/4/8 identical: true (hash a5888f60, value 0.846968)`; p50s 0.389ms (workers=0), 0.718ms (1), 61.038ms (2), 61.499ms (4). The `identical` verdict is computed at `parallel-bench.ts:242-255` as equality of `hashF32(Float32Array.from([checksumScalar(value)]))` — a hash of a **6-decimal-rounded** scalar, so sub-`1e-6` divergence would be invisible. (The bench's `--json` artifact could not be written because `/tmp` was 100% full; stdout is the observed evidence.)

## What works

- The bench-only `nightCloseParallel` does exercise 0/1/2/4 (and 8 by default) workers and reports them identical under its 6dp digest.
- `shards.ts#shardCount:32-40` clamps worker counts to a positive bounded shard count, so the bench path is deterministic.

## What is broken or missing for an AI agent

- **The named validity harness never reaches `nightCloseParallel`.** `runPerformanceProfile` only calls `nightCloseSync` and `nightCloseShardedInline` (`performance.ts:368-369,378`), both with the hard-coded single-shard path. Any "sharded parity" claim published by validity rests on 0-vs-1 only; 2/4/8 workers are untested there.
- The bench verdict is not bit-identical — it is `checksumScalar` (6dp) hashed with `hashF32` (`kernels.ts#checksumScalar:95-97`), so it cannot prove the `lat.md/spatial-realism.md#Parallel determinism and caching:21` "bit-identical" claim for multi-worker runs.
- The bench is an operator script, not reachable through `farmbench` CLI or `listTools()` (probe: no worker-count tool).

## Fix

1. Give `nightCloseShardedInline` a validated `shardCount` parameter (or call `nightCloseParallel` with `workers` from the harness) and have `runPerformanceProfile` iterate `0,1,2,4,8`, recording a per-count result.
2. Compare raw `Object.is`/bit patterns in the bench verdict instead of `hashF32(checksumScalar(value))`; keep 6dp only for human-readable display.
3. Wire the multi-worker comparison into the published profile field (see stage 8), not just bench stdout.

## Evidence citations

Probe fields `sharded.meta`, `arity.nightCloseShardedInline`, `bitIdentical(strictEq)`; bench stdout; `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline:60-94`, `#nightCloseSync:41-52`; `scripts/bench/parallel-workers.ts#nightCloseParallel:34-83`; `scripts/bench/parallel-bench.ts:221-255`; `src/farmbench/engine/spatial/parallel/shards.ts#shardCount:32-40`.
