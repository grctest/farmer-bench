# Stage 4 — Single shard

Question: confirm whether `nightCloseShardedInline` hard-codes one shard, so a multi-worker parity claim would be untested.

## Source evidence

It does **not** hard-code one shard:

- `const shardCount = input.shardCount ?? 1;` with validation (`pool.ts:69-75`).
- The harness loops `NIGHT_CLOSE_PARITY_SHARD_COUNTS = [1, 2, 4, 8]` (`validity/performance.ts:210,435`), calls the sharded path with each count, and records `shardCount`, both values, both digests, worker counts and `pass = Object.is(...)` per entry (`:441-455`). The aggregate `parity.bitIdentical` is true only if every count passes (`:459-465`).
- The live grid-parity notice calls it with `GRID_SHARD_PARITY_SHARD_COUNT = 4` (`grid-tick.ts:1085-1100`).

The default of 1 applies only when a caller omits `shardCount` (for example `verifyNightCloseParity`'s default or a test).

## What is still untested

- Multi-shard **with multiple layers**, because the synthetic input uses `layers: 1` (stage 3).
- Multi-field inputs: `syntheticNightCloseInput` uses one field; `planGridShards` per field is exercised only once.

## Assessment

The "hard-codes one shard" suspicion is false. The multi-shard claim is tested at [1,2,4,8], but only on a one-layer, one-field input.

Runtime behavior: **not re-probed**.
