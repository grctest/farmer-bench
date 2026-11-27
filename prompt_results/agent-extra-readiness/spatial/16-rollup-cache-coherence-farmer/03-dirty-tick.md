# 3. Dirty tick — version bump and entry clearing

A real cell change plus a tick must bump the dirty version and drop memoized entries before any reader recomputes. This stage verifies the invalidation producer, not just the memo consumer.

## What works

- `markRollupDirty(cache, reason)` increments `version` and `bumps`, records `lastBumpReason`, and calls `cache.entries.clear()`. The unit test `dirty bump forces exactly one recompute with the new value` mutates a raster cell, bumps, and confirms the cached mean equals the fresh recompute.
- `applyGridTickToState` calls `markRollupDirty(input.world?.rollupCache ?? globalRollupCache, 'grid-tick:${fieldId}')` at the tail of `updateDirtyChunks` (`grid-tick.ts:529-532`). In the seed-1 probe, forcing `entry.field.layers.moistureMm[0] += 500` and `entry.dirty.markAll()` then calling `end_phase` bumps the **world** cache version 1→2 and clears its entries (`entries: 0`), with `lastBumpReason: 'grid-tick:F-001'`.
- `notifyZoneCommits` (`rollup-cache.ts:168-172`) bumps only when `committedZoneCount > 0`, and the scheduler calls it with the committed zone count (`scheduler/index.ts:484`) — so no-op zone work does not invalidate.

## What is broken or missing

- **Invalidation producers target two different caches.** Grid ticks bump `session.gridWorld.rollupCache`; zone commits bump the module-global `globalRollupCache`. After a `plant_field` that commits one zone, the seed-1 probe shows `global {version:1, lastBumpReason:'zone-commits:1'}` while the world cache's reason stays `grid-tick:F-001`. A zone commit therefore does not invalidate the per-run memo the tools actually read.
- **`updateDirtyChunks` returns early on a clean chunk list** (`grid-tick.ts:408`), so a clean tick does not bump — correct per the "dirty tick" contract, but it means version advances only when dirty bits were set, not on every `end_phase`.
- **A direct `entries.clear()` bypasses the version API** in `session-snapshot.ts:136` on batch rollback. It is safe for correctness (a cleared cache recomputes) but does not increment `bumps` or set `lastBumpReason`, so telemetry under-reports invalidations.
- **Dirty bits exist but never produce a quality close.** In the seed-1 phase-detail probe, `dirtyBefore: 2` at every phase, yet `dirtyClosed: 0` at every night — the cells are never closed through `closeDayCell`/`qDayRollup` (see stage 5 and F1).

## Probe evidence

`/tmp/opencode/probe-spatial-16/cache-coherence-probe.ts` (seed 1):

```
GRID_ENTRY {"cellM":10,"cells":1620,"moistureBefore":140.8590850830078,"qDayBefore":1}
AFTER_DIRTY_TICK moisture 140.8590850830078 -> 640.8590698242188 version 1 -> 2
CACHE after:dirty-tick world {"version":2,"entries":0,"hits":1,"misses":1,"bumps":2,"lastBumpReason":"grid-tick:F-001"}
                         global {"version":0,"entries":0,"hits":0,"misses":0}
```

`/tmp/opencode/probe-spatial-16/season-probe.ts` after 1460 ticks:

```
CACHE_WORLD {"version":1095,"entries":0,"hits":0,"misses":0,"bumps":1095,"lastBumpReason":"grid-tick:F-001"}
CACHE_GLOBAL {"version":1,"entries":0,"hits":0,"misses":0,"bumps":1,"lastBumpReason":"zone-commits:1"}
```

## How to fix

1. Make cache ownership explicit: change `notifyZoneCommits(committedZoneCount)` to `notifyZoneCommits(cache: RollupCache, committedZoneCount: number)` and pass `session.gridWorld.rollupCache` from the scheduler, or remove `globalRollupCache` entirely and route every bump through the world cache.
2. Replace `session.gridWorld.rollupCache.entries.clear()` with `markRollupDirty(session.gridWorld.rollupCache, 'batch-rollback')`.
3. Add a dispatcher-level probe that asserts world-cache version and entries after a real tool-driven cell change, not only the unit-level `markRollupDirty` call.

See findings F3 and F5 in [findings-and-fixes.md](findings-and-fixes.md).

## Anchors

`lat.md/spatial-realism.md#Parallel determinism and caching`, `lat.md/engine-support.md#Zone commits and spatial health`, `lat.md/runner-internals.md#Session snapshots and perturbation`, `src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty`, `#notifyZoneCommits`, `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`, `src/farmbench/engine/scheduler/index.ts#runScheduler`.
