# 04 — Single-shard default

## Contract from the docs

`lat.md/spatial-internals.md#Shards and reference close`: `shardCount` clamps the worker count to `min(workers, total)` and at least one, so `--workers=0` maps to the single-thread fallback before planning. Nothing states what `nightCloseShardedInline` does when `shardCount` is omitted.

## Source

`src/farmbench/engine/spatial/parallel/pool.ts:61`:

```ts
const shardCount = input.shardCount ?? 1;
```

With `shardCount === 1` the sharded path is **not sharded at all**:

- `planGridShards(fieldId, cells, 1)` yields one shard `[0, cells)` → `gridShardSum({start:0,end:raster.length})`, the exact same call `referenceNightClose` makes;
- `planHerdShards(herdId, herd.length, 1)` yields one `[0, herd.length)` shard → identical order;
- `recombineNightClose` divides the same way.

So a sharded close called without a shard count is **tautologically bit-identical** to the reference. The only way the parity claim is ever meaningfully tested is when the caller supplies `shardCount > 1`.

## Where it matters

- `nightCloseShardedInline` with no `shardCount` is what `tests/unit/parallel-determinism.test.ts:56` calls for its "inline" assertion (`const inline = nightCloseShardedInline(input).value;`) — the multi-worker coverage in that test comes only from the `nightCloseParallel` loop that follows.
- `runPerformanceProfile`'s **timing** sample measures `nightCloseShardedInline(nightCloseInput)` with `nightCloseInput` carrying **no** `shardCount` (`performance.ts:556`), so the published `grid_night_close` p95 is the **single-shard** inline timing, not the 4/8-shard one. The parity verdict is a separate loop (`NIGHT_CLOSE_PARITY_SHARD_COUNTS = [1,2,4,8]`).
- The live notice explicitly passes `shardCount: GRID_SHARD_PARITY_SHARD_COUNT` (4) (`grid-tick.ts:1540`), so it is not affected.

## Runtime evidence (`--seed 1`)

`probes/probe-01-parity-identity.seed1.ts` shows the shard count reaching the result:

- synthetic input: shards 1/2/4/8 all `bitIdentical=true` with `workers=1/2/4/8`.
- 18-layer input: `shards=1` is bit-identical; `shards=2/4/8` are not (see 03).

`probes/probe-03-performance-profile.seed1.ts` shows the profile's `parities` array exercising 1/2/4/8 but its `parity` summary block reporting `workerCounts: {sync: 0, sharded: 1}` because the summary is copied from the `shardCount: 1` entry (see 08).

## What works / what is broken

- **Works:** shard count is genuinely caller-selected; invalid values throw (`RangeError('shardCount must be a positive safe integer')`); the default of 1 keeps the no-argument call cheap and trivially correct.
- **Broken:** the default is a silent trap — a caller who forgets `shardCount` gets a "sharded" result that proves nothing, and the profile's timing label measures exactly that trivial call.
- **Broken:** because `shardCount` is not a field of the profile's `grid_night_close` timing input, "grid night-close" p95 measures the 1-shard path; the 100 ms budget in `PERFORMANCE_BASELINE` is therefore not a multi-shard budget.

## Fix

- Make `shardCount` required on `nightCloseShardedInline` (or default it to a named constant `DEFAULT_NIGHT_CLOSE_SHARD_COUNT = 4`), so a caller cannot accidentally get a 1-shard "parity" result.
- In `runPerformanceProfile`, pass `{...nightCloseInput, shardCount: NIGHT_CLOSE_PARITY_SHARD_COUNTS.at(-1)}` to the timed `grid_night_close` sample, or publish a separate per-shard timing; and have the summary `parity` block copy the **largest** shard count rather than `parities[0]`.
