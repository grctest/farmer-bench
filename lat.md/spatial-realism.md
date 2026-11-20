# Spatial realism

Realism runs add field zones, raster grid truth, and deterministic sharding without touching standard hashes.

Zones and grids exist only behind data presence and the realism ruleset. Standard runs never allocate rasters, so their hashes stay legacy-identical. See [[architecture#Rulesets and comparability]] and [[crops]] for the agronomic meaning.

## Field zones

A field can split into up to six zones with their own soil, crop, and yield potential.

[[src/farmbench/engine/field-zones.ts#FIELD_ZONES_MAX]] caps zone count and [[src/farmbench/engine/field-zones.ts#assertFieldZones]] validates acreage and shape. [[src/farmbench/engine/field-zones.ts#buildFieldZonesFromSamples]] and [[src/farmbench/engine/field-zones.ts#rollupZoneScalars]] build and aggregate zones, while [[src/farmbench/engine/crop-zones.ts#plantZone]], [[src/farmbench/engine/crop-zones.ts#advanceAllZones]], and [[src/farmbench/engine/crop-zones.ts#harvestZone]] run the zone crop lifecycle. The agronomy tick calls `advanceAllZones` for fields carrying zone stands using local weather at the same per-phase GDD cadence as field stands, so realism-zone crops develop between planting and harvest.

## Grid truth

Rasters hold per-cell layers advanced on a fixed grid cadence in dirty chunks.

[[src/farmbench/engine/spatial/grid.ts#createGridRef]] defines geometry with [[src/farmbench/engine/spatial/grid.ts#CHUNK_CELLS]] chunks, and [[src/farmbench/engine/spatial/layers.ts#LAYER_NAMES]] plus [[src/farmbench/engine/spatial/layers.ts#QUALITY_CHANNELS]] name the tracked fields. [[src/farmbench/engine/spatial/layers.ts#allocFieldGrid]] allocates storage and [[src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState]] advances the world, gated by [[src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled]]. [[src/farmbench/engine/spatial/grid-tick.ts#GridWorld]] and [[src/farmbench/engine/spatial/grid-tick.ts#createGridWorld]] give each run an owned world keyed by `seed::fieldId` with its own rollup cache; [[src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta]] encodes field-level chunk deltas for replay.

## Parallel determinism and caching

Sharded Night close must be bit-identical to the single-threaded reference.

[[src/farmbench/engine/spatial/parallel/pool.ts#nightCloseSync]] is the reference path and [[src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline]] is the sharded path sharing one sorted merge. [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache]] memoizes zone means, and [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty]] invalidates them without changing math.

## Grid snapshots

Grid state is persisted beside farm state so realism replay can restore rasters exactly.

[[src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid]] and [[src/farmbench/engine/spatial/grid-tick.ts#restoreFieldGrid]] round-trip a field with a checksum, and [[src/farmbench/engine/spatial/grid-tick.ts#GRID_TICKS_PER_YEAR]] fixes cadence. Snapshots are bound to phase commits in [[persistence#Run store]].
