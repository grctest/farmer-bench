# Spatial Parallel Execution

This folder shards grid work across workers without changing deterministic results: chunk sharding, the persistent worker pool, the rollup cache for cross-chunk reductions, level-of-detail selection, per-cell parallel kernels, and snapshot deltas for efficient state transfer. Every reduction sorts by chunk id first so worker count and completion order never affect the hashed outcome.

| File                                     | Purpose                                                                      |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| [shards.ts](./shards.ts)                 | Deterministic chunk-to-worker sharding and shard boundary definitions.       |
| [pool.ts](./pool.ts)                     | Persistent worker pool lifecycle, task dispatch, and completion ordering.    |
| [kernels.ts](./kernels.ts)               | Parallel variants of the per-cell kernels used by pooled workers.            |
| [rollup-cache.ts](./rollup-cache.ts)     | Cached cross-chunk rollups with invalidation on dirty-bit changes.           |
| [lod.ts](./lod.ts)                       | Level-of-detail selection trading cell resolution for benchmark throughput.  |
| [snapshot-delta.ts](./snapshot-delta.ts) | Compact deltas for grid snapshots moved between the main thread and workers. |

## Plan alignment and progress

This supports the realism/02 performance track and the parallel benchmark harness in `scripts/bench/`. Parallelism is an execution detail only: the canonical tick order, RNG addressing (`grid/<fieldId>/chunk/<chunkId>` phase coordinates), and hashed state must match single-threaded execution exactly.
