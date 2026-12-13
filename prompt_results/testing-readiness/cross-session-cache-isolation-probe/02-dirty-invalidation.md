# Surface 2: dirty invalidation

Objective 2 - a mutated chunk invalidates the corresponding rollup in the same
session.

## Intended behaviour

`lat.md/spatial-internals.md`: dirty chunks are the write unit; roll-ups are
memoized and must be invalidated when rasters change. `lat.md/spatial-realism`:
parallel determinism and caching never change engine math.

## Source evidence

- Raster writes bump the owning cache:
  `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` calls
  `markRollupDirty(options.world?.rollupCache ?? globalRollupCache, ...)` when
  `rasterChanged` (1352-1356).
- Zone commits invalidate every live cache:
  `src/farmbench/engine/scheduler/index.ts:1169` calls `notifyZoneCommits`, which
  loops over live caches and calls `markRollupDirty`
  (`rollup-cache.ts#notifyZoneCommits:223-229`).
- `markRollupDirty` (`rollup-cache.ts:92-101`) increments `version`, clears every
  entry and records the reason; `cachedZoneMean` only returns a hit when the
  entry version equals the cache version (175).
- The per-entry zone cell index cache is keyed by the zone id/acre signature
  (`grid-tick.ts#closeNightChunks:972-1006`), which only changes when zones
  change - cell indices do not depend on raster bytes, so dirty chunks do not
  need to invalidate them.

## Assessment

**Pass, with a conservative over-invalidation.** `notifyZoneCommits` bumps
*every* live session cache, not only the committing session's, so one session's
zone commit forces recomputation in another. That costs time and never changes a
value - the recomputed mean is identical - but the registry it walks is never
pruned (LOW-2 in [findings-and-fixes.md](findings-and-fixes.md)).

Runtime not re-probed.
