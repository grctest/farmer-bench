# Spatial internals

Kernels, level-of-detail estimates, shard plans, delta encoding, and coverage masks implement grid realism efficiently.

The design goal is bit-identical results whether work runs in one thread or many. See [[spatial-realism#Parallel determinism and caching]] for the public path.

## Cell kernels

Per-cell water and nutrient kernels are pure functions of their inputs.

[[src/farmbench/engine/spatial/kernels.ts#waterCellTick]] advances cell water with [[src/farmbench/engine/spatial/kernels.ts#CELL_EPSILON]] tolerance, and the nutrient kernel follows the same contract. Purity keeps sharding safe.

## Shards and reference close

Shard planners split work by stable key, and a reference implementation defines correct output.

[[src/farmbench/engine/spatial/parallel/shards.ts#planGridShards]] and [[src/farmbench/engine/spatial/parallel/shards.ts#planHerdShards]] build deterministic shards. [[src/farmbench/engine/spatial/parallel/kernels.ts#referenceNightClose]] is the single-threaded truth, with [[src/farmbench/engine/spatial/parallel/kernels.ts#hashF32]] hashing results for parity checks.

## Level of detail

Grid memory estimates and LOD decisions prevent unbounded memory use.

[[src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB]] projects memory from cells and layers against [[src/farmbench/engine/spatial/parallel/lod.ts#DEFAULT_MAX_GRID_MB]]. [[src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning]] surfaces downgrades to the agent.

## Delta encoding

Dirty-chunk deltas encode only changed cells for snapshots and replay.

[[src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks]] finds changes and [[src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta]] serializes them. [[src/farmbench/engine/spatial/parallel/snapshot-delta.ts#decodeDelta]] restores a delta deterministically.

## Coverage masks

Coverage masks prove which cells a pass actually worked.

[[src/farmbench/engine/spatial/coverage.ts#rasterizePasses]] rasterizes passes and [[src/farmbench/engine/spatial/coverage.ts#fullCoverPasses]] detects full coverage. [[src/farmbench/engine/spatial/coverage.ts#workedFraction]] measures worked area for roll-ups.
