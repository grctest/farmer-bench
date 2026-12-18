# Stage 4 — Single shard

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline:61` reads
  `const shardCount = input.shardCount ?? 1` and validates it is a positive safe integer
  (`:62-64`). The returned `workers` field is that count (`:93`), with `fallback: false` (`:94`).
- The published harness does **not** rely on the default. `performance.ts#runPerformanceProfile`
  sweeps `NIGHT_CLOSE_PARITY_SHARD_COUNTS = [1, 2, 4, 8]` (`performance.ts:217`) and passes an
  explicit `shardCount` on every call (`:552-555`); each result records `workerCounts` from the
  returned `workers` (`:564-567`). So the default-1 path is not what publishes the multi-worker
  claim.
- The runner notice chooses an explicit `GRID_SHARD_PARITY_SHARD_COUNT = 4`
  (`grid-tick.ts:133`, passed at `:1533`) and records both `syncWorkers: 0` and
  `shardedWorkers: 4` in metadata (`:1552-1553`).
- `shards.ts#shardCount` (lines 25–34) clamps to `min(workers, total)` with a floor of 1; workers 0
  is rejected there (mapping to the single-thread fallback happens in
  `scripts/bench/parallel-workers.ts:41,222`, not in `shardCount`). This matches
  `lat.md/spatial-internals#Shards and reference close`.

## What is broken or missing for an agent

- A caller that omits `shardCount` gets a single shard but a result labelled as a non-fallback
  sharded close (`workers: 1, fallback: false`). Any such call leaves the multi-worker parity claim
  untested. Finding L1.
- No tool or CLI run flag lets an agent request a specific shard count; `--shard-parity` is a
  fixed 4-shard notice, and `--workers` is bench-only.

## How to fix

- Make `shardCount` required on `NightCloseInput` (drop `?? 1`) so a missing count fails loudly, or
  keep the default but add a `shardCount` field to `NightCloseResult` and have the harness/notice
  publish it explicitly. The harness already stores `shardCount` in its `NightCloseParity`
  (`performance.ts:202`), so only the pool result needs the field.
- If a single-shard smoke path is intentional, label it `singleShard: true` rather than
  `fallback: false`.

## Evidence

source-verified (`pool.ts:61-64,93-94` → `performance.ts:217,552-555,564-567`;
`grid-tick.ts:133,1533,1552-1553`). Runtime not re-probed.
