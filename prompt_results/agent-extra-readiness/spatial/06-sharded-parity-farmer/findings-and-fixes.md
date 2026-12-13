# Findings and fixes

Severity-ranked. Source-only evidence; runtime **not re-probed** per `_rerun/RULES.md`.

## High

### H1. Multi-layer sharded parity is mathematically unsafe and untested

- **Where:** `gridShardSum` (`src/farmbench/engine/spatial/parallel/kernels.ts:32-43`) strides by `layers` from each shard's `startCell`; `planGridShards` (`parallel/shards.ts:57-82`) splits contiguous cells evenly, so shard starts are generally not multiples of `layers`; the parity harness input sets `layers: 1` (`src/farmbench/validity/performance.ts#syntheticNightCloseInput`).
- **Live chain:** `nightCloseShardedInline` ← `runPerformanceProfile` (`performance.ts:437`) and `shardParityNoticeForEntry` (`grid-tick.ts:1097-1100`, 18 layers, 4 shards, opt-in flag).
- **Effect:** for `layers > 1` the sharded sum visits a different set of lane indices than the reference; parity can fail spuriously (live notice) while the harness reports pass (layers 1). A multi-layer parity claim is not supported by the published evidence.
- **Fix:** make the shard plan layer-aligned (`shardTotal = min(workers, floor(cells / layers))`, boundaries at multiples of `layers`), or iterate complete layer groups per cell in `gridShardSum` (`for (cell; cell < end; cell += layers)`) with start floored/ceiled to a layer boundary. Then set the harness input to `layers = 3` (or 18) and assert per-count bit identity.

## Medium

### M1. Aggregate parity entry can mislead

- **Where:** `performance.ts:457-465` spreads the first per-count entry then sets `shardCount: 0` and the aggregate `bitIdentical`.
- **Effect:** a reader of `parity` alone sees `shardCount: 0` with the first count's values; only `parities` is exact.
- **Fix:** publish the aggregate as `{ allBitIdentical, counts: [...] }` without copying one entry, or label the copied fields explicitly.

### M2. No golden digest pins the reference implementation

- **Where:** `hashF32` digests are compared to each other; no committed expected value exists.
- **Effect:** a regression shared by both paths passes parity.
- **Fix:** add a committed `hashF32([referenceNightClose(syntheticInput)])` golden with a test that fails on drift.

## Low

### L1. `verifyNightCloseParity` has no live caller

- **Where:** `src/farmbench/engine/spatial/parallel/pool.ts:134-146`; only its definition exists in `src/`, `scripts/`, `tests/`.
- **Fix:** use it in the harness (it is the natural comparison helper) or remove it.

### L2. `benchNightClose` does not exist

- **Where:** the prompt and some prose refer to `src/farmbench/engine/spatial/io.ts#benchNightClose`; no such symbol exists.
- **Fix:** update the reference to `runPerformanceProfile`'s `grid_night_close` case.

### L3. Shard keys are shard indices, not chunk ids

- **Where:** `planGridShards` keys are `${fieldId}:${String(chunkId).padStart(6,'0')}` where `chunkId` is the loop index (`shards.ts:70-78`), while `lat.md/spatial-internals.md#Shards and reference close` describes them as zero-padded chunk ids.
- **Fix:** correct the doc or derive the key from a real chunk id.
