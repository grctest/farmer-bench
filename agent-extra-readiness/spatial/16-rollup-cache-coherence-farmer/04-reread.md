# 4. Re-read — recompute instead of returning a stale value

After a dirty tick, the next agent read must recompute the changed zone mean. This stage checks the observable before/after value and the counter that proves a recompute occurred.

## What works

- With the version bumped and entries cleared, the next `get_grid_status` call goes through `cachedZoneMean` on a miss and recomputes from the current raster bytes. In the seed-1 probe, `zoneMoistureMm.Z-01` changes from `139.37898478566865` (warm) to `139.05386858339662` (after the raster mutation and tick), and `misses` goes 1→2 while `hits` stays 1. The memo is not masking the change.
- This matches the determinism guarantee in `lat.md/spatial-realism.md#Parallel determinism and caching`: a cached hit returns the value a fresh `zoneMean` would produce for the same raster at the same version, and bumping only forces recompute.
- The full unit suite (`bun test tests/unit/parallel-rollup-cache.test.ts`) exercises both hit-after-warm and recompute-after-bump paths and passes 6/6.

## What is broken or missing

- **The re-read proves coherence for moisture only.** The changed raster value is a moisture layer; the cached key is `layer: 'moistureMm'`. The quality/lens quantity (`qDay`) is not cached and, in a seeded season, is never produced (stage 5). So "re-read reflects the change" is true for a value no decision consumes.
- **A second bump occurs between the forced tick and the re-read** in the probe (world version 2→3, `misses` 1→2, `entries: 0`). The probe's `get_grid_status` call was preceded by a phase-advance/state-rebind sequence; the important observation is that version and entries moved together, so no stale entry survived. This needs a cleaner isolated dispatcher probe before treating the exact bump count as a contract.
- **No tool exposes the recompute.** The agent sees a new `zoneMoistureMm` but no `hits`/`misses`/`version`, so it cannot distinguish "recomputed" from "always fresh." `rollupCacheStats` remains operator-only and points at the global cache.

## Probe evidence

`/tmp/opencode/probe-spatial-16/cache-coherence-probe.ts` (seed 1):

```
(warm)      liveGrid {"zoneMoistureMm":{"Z-01":139.37898478566865}}   world hits 1 misses 1 version 1
(dirty)     world version 1 -> 2, entries 0, lastBumpReason grid-tick:F-001
(reread)    liveGrid {"zoneMoistureMm":{"Z-01":139.05386858339662}}   world hits 1 misses 2 version 3
            global {version:0,...}  telemetry {version:0,...}
```

## How to fix

1. Include `rollupCacheStats(context.rollupCache)` in `get_grid_status`/`get_field_status` responses so a recompute after a bump is observable to the agent before `end_phase`.
2. Extend the cache unit test and a dispatcher probe to cover a **quality** layer (see stage 5), not just `moistureMm`.
3. Isolate the re-read probe from phase-advance side effects and assert `version_after_read === version_after_bump` when no tick intervenes.

See findings F4 and F6 in [findings-and-fixes.md](findings-and-fixes.md).

## Anchors

`lat.md/spatial-realism.md#Parallel determinism and caching`, `lat.md/spatial-internals.md#Cell kernels`, `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean`, `src/farmbench/tools/registry/observability.ts#liveGridSummary`, `tests/unit/parallel-rollup-cache.test.ts` (`dirty bump forces exactly one recompute with the new value`).
