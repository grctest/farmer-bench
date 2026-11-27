# Spatial internals

Kernels, level-of-detail estimates, shard plans, delta encoding, and coverage masks implement grid realism efficiently.

The design goal is bit-identical results whether work runs in one thread or many. See [[spatial-realism#Parallel determinism and caching]] for the public path.

## Cell kernels

Per-cell water and nutrient kernels are pure functions of their inputs.

[[src/farmbench/engine/spatial/kernels.ts#waterCellTick]] advances cell water with [[src/farmbench/engine/spatial/kernels.ts#CELL_EPSILON]] tolerance, and the nutrient kernel follows the same contract. Purity keeps sharding safe. [[src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick]] collects per-channel GDD-weighted quality samples, and [[src/farmbench/engine/spatial/kernels.ts#closeDayCell]] closes the day as `q_day = prod Q_c^s_c` using [[src/farmbench/engine/spatial/kernels.ts#DEFAULT_SENSITIVITIES]] (which sum to one), with a zero-GDD fallback to the unweighted thermal mean. Liebig nutrient caps and burn thresholds keep per-cell means from reproducing the legacy whole-field burn bug.

## Cell addressing and hashing

Each cell draw has a canonical address independent of chunk layout, so sharding cannot change the stream.

[[src/farmbench/engine/spatial/grid.ts#cellRngIndex]] salts a chunk-local offset per layer-use so draws for different layers never share a counter address. [[src/farmbench/engine/spatial/grid.ts#DirtyChunks]] tracks changed chunks as a bitset, and [[src/farmbench/engine/spatial/grid.ts#hashCells]] folds chunk-ordered cells into a parity digest with a hoisted `DataView` layout that is byte-identical to the per-cell form.

## Shards and reference close

Shard planners split work by stable key, and a reference implementation defines correct output.

[[src/farmbench/engine/spatial/parallel/shards.ts#planGridShards]] and [[src/farmbench/engine/spatial/parallel/shards.ts#planHerdShards]] build deterministic shards. [[src/farmbench/engine/spatial/parallel/kernels.ts#referenceNightClose]] is the single-threaded truth, with [[src/farmbench/engine/spatial/parallel/kernels.ts#hashF32]] hashing results for parity checks.

## Level of detail

Grid memory estimates and LOD decisions prevent unbounded memory use.

[[src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB]] projects memory from cells and layers against [[src/farmbench/engine/spatial/parallel/lod.ts#DEFAULT_MAX_GRID_MB]]. [[src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning]] surfaces downgrades to the agent, while [[src/farmbench/engine/spatial/parallel/lod.ts#decideLOD]] and [[src/farmbench/engine/spatial/parallel/lod.ts#enforceLOD]] apply the `1 → 5 → 10` coarsening ladder and mark a degraded run with a non-null warning.

## Delta encoding

Dirty-chunk deltas encode only changed cells for snapshots and replay.

[[src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks]] finds changes and [[src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta]] serializes them. [[src/farmbench/engine/spatial/parallel/snapshot-delta.ts#decodeDelta]] restores a delta deterministically.

## Coverage masks

Coverage masks prove which cells a pass actually worked.

[[src/farmbench/engine/spatial/coverage.ts#rasterizePasses]] rasterizes passes and [[src/farmbench/engine/spatial/coverage.ts#fullCoverPasses]] detects full coverage. [[src/farmbench/engine/spatial/coverage.ts#workedFraction]] measures worked area for roll-ups.

## Cell nutrient and spray health

Realism applications are resolved per cell, with burn thresholds that keep cell-level means from breaking legacy whole-field behavior.

[[src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones]] and [[src/farmbench/engine/spatial-nutrients-spray-health.ts#applyManureToZones]] spread nutrients into zones, with [[src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell]] drawing demand and [[src/farmbench/engine/spatial-nutrients-spray-health.ts#spreadPestZoneToZone]] moving pest pressure. [[src/farmbench/engine/spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable]] pins the burn thresholds: [[src/farmbench/engine/spatial-nutrients-spray-health.ts#N_BURN_FLOOR]], [[src/farmbench/engine/spatial-nutrients-spray-health.ts#PK_BURN_RATIO_TRIGGER]], and [[src/farmbench/engine/spatial-nutrients-spray-health.ts#SPRAY_OVER_RATE_TRIGGER]] feed [[src/farmbench/engine/spatial-nutrients-spray-health.ts#burnFactorsForSoil]] and [[src/farmbench/engine/spatial-nutrients-spray-health.ts#sprayDamageForDeposit]]. [[src/farmbench/engine/spatial-nutrients-spray-health.ts#bufferMaskBlocked]] enforces setbacks, and [[src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell]] plus [[src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup]] aggregate cell quality. [[src/farmbench/engine/spatial-nutrients-spray-health.ts#PK_BURN_RATIO_TRIGGER]] is calibrated to 25 with a [[src/farmbench/engine/spatial-nutrients-spray-health.ts#PK_BURN_MIN_SOIL_KGHA]] floor of 1500 kg/ha, so over-applied fields burn while normal calibrated soil stays at quality 1.

## Grid IO

[[src/farmbench/engine/spatial/io.ts]] serialises and restores the full field grid — rasters, accumulators, dirty bits and checksum — so phase snapshots and archives cover spatial state.

[[src/farmbench/engine/spatial/io.ts#GridSnapshot]] is a version-1 record holding every raster from [[src/farmbench/engine/spatial/layers.ts#LAYER_NAMES]], the `tickWeight` and `tickWeightThermal` arrays, the `runningDayQ` accumulators for [[src/farmbench/engine/spatial/layers.ts#QUALITY_CHANNELS]], `qDay`, a dirty-bit snapshot, soil capacity/wilting point and an FNV checksum. [[src/farmbench/engine/spatial/io.ts#snapshotGrid]] copies each typed array into a plain array and computes the checksum with [[src/farmbench/engine/spatial/grid.ts#hashCells]] over the layers, so the digest is byte-identical to the per-cell form used elsewhere.

[[src/farmbench/engine/spatial/io.ts#restoreGrid]] rejects any non-version-1 snapshot, allocates fresh rasters with [[src/farmbench/engine/spatial/layers.ts#allocFieldGrid]] using the stored soil bounds and neutral nutrient defaults, copies every array after validating its length equals the cell count, restores [[src/farmbench/engine/spatial/grid.ts#DirtyChunks]], and throws `RangeError` if the recomputed checksum differs — so a truncated or tampered snapshot cannot load silently.

Headland handling is separate from night arithmetic. [[src/farmbench/engine/spatial/io.ts#headlandMask]] validates length and returns a copy of the `worked` mask (`1` inside worked zone strips, `0` for headland/unworked cells where zone acres are below field acres) so roll-ups can exclude or down-weight them. [[src/farmbench/engine/spatial/io.ts#workedMean]] then averages a layer over worked cells only, throwing when the mask is misaligned or no cells are worked. Night close itself lives in [[src/farmbench/engine/spatial/kernels.ts#closeDayCell]]; this module only serialises its result.
