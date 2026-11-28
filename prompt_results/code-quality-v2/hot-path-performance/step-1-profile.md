# Step 1 — Profile (current source)

Evidence: **[RT]** (`bun run bench:tick`, seed 1, captured in `/tmp/opencode/evidence/bench-tick.txt`), **[SRC]** for source locations.

## Measured baseline (this re-run)
| Path | n | p50 | p95 | mean | max | budget |
|---|---|---|---|---|---|---|
| Standard engine tick | 40 | 2.504 ms | 17.421 ms | 3.833 ms | 24.118 ms | p95 <= baseline x1.1 |
| Synthetic realism_v1 (2x162,000 cells x3 + 1500 head) | 40 | 0.293 ms | 0.834 ms | 0.335 ms | 0.867 ms | p95 <= 500 ms/tick |

Realism raster 3.7 MB, checksum **33.8787** — identical to the prior baseline. Heap 5.0 MB -> 24.6 MB (delta 19.59 MB). Exit 0. Both paths are comfortably within budget; the tick p95 improved from the prior 22.702 ms and realism p95 from 0.953 ms.

## Hot-path map
- Tick/state hashing: `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/facade.ts#stateHash` (now `canonicalHashCached`, `facade.ts:398-399`). [SRC]
- Canonical serialization: `src/farmbench/core/canonical.ts#canonicalStringifyCached` (25-27, WeakMap at 16), `#canonicalHash`, `#canonicalHashCached` (53-57), `#compareCodeUnits` (181). [SRC]
- Observation: `src/farmbench/engine/observe.ts#cachedObservation` (674, FIFO 16) vs `#buildObservation` (2377); provider uses the cache (`providers/prompt.ts:374`), tool does not (`tools/registry/observe.ts:311`). [SRC]
- RNG: `src/farmbench/core/rng.ts#prefixBytes` (148-172, 1024-entry prefix cache at 128-131), `#drawUniform` (180-214). [SRC]
- Rollup: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache` (54-67), `#cachedZoneMean` (133-156). [SRC]
- LOD: `src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB` (bounded by `maxGridMB`). [SRC]
