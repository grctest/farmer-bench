# 2. Warm the cache — miss once, hit at the current version

The cache contract in `lat.md/spatial-realism.md#Parallel determinism and caching` says `createRollupCache` memoizes zone means and `cachedZoneMean` recomputes only on a version miss. This stage verifies that an agent reading a zone mean actually warms the memo.

## What works

- `createRollupCache()` returns `{ version: 0, hits: 0, misses: 0, bumps: 0, lastBumpReason: null, entries: Map(0) }`; `createGridWorld()` gives each run its own cache.
- `cachedZoneMean` keys on `fieldId|zoneId|layer|v${version}` and checks `hit.version === cache.version` before returning, so a version-scoped key cannot return a stale entry across a bump.
- The seed-1 probe shows the warm behavior exactly: first `get_grid_status` on a live raster produces `misses: 1, hits: 0, entries: 1`; the second identical call produces `hits: 1, misses: 1, entries: 1` with identical `zoneMoistureMm`. This is a real memoized read, not a recompute each call.
- `cachedFieldRollup` composes per-zone `cachedZoneMean` results with `fieldRollup` acres weighting; the unit test confirms it equals an uncached acres-weighted recompute.

## What is broken or missing

- **`get_field_status` does not warm the cache at all.** Its handler signature is `invoke: (state, args)` — it receives no `ToolInvocationContext` and never calls `liveGridSummary`. The prompt's persona step ("warm a zone mean with `get_field_status`") cannot succeed. Only `get_grid_status` passes `context` into `liveGridSummary` → `cachedZoneMean` (`observability.ts:412-448, 459-460, 510`).
- **The cached quantity is moisture, not quality.** `liveGridSummary` calls `cachedZoneMean(..., 'moistureMm', ...)`. `qDay`/quality is never cached, so warming the memo cannot warm any value that field quality or NAV consumes.
- **The warm is invisible.** No tool payload includes `hits`, `misses`, or `version`; an agent cannot tell a hit from a miss. `rollupCacheStats` exists (`rollup-cache.ts:78-94`) but reaches only operator telemetry — and that telemetry reads the global cache, which stayed at `version 0, hits 0, misses 0` while the world cache warmed.

## Probe evidence

`/tmp/opencode/probe-spatial-16/cache-coherence-probe.ts` (seed 1, after one allocating tick):

```
CACHE initial            world {version:1, entries:0, hits:0, misses:0}  global {version:0,...} telemetry {version:0,...}
TOOL get_field_status    code OK liveGrid? false zoneMoisture? false version? false
CACHE after:get_field_status  world {version:1, entries:0, hits:0, misses:0}  (unchanged)
TOOL get_grid_status     liveGrid {"zoneMoistureMm":{"Z-01":139.37898478566865}}
CACHE after:get_grid_status   world {version:1, entries:1, hits:0, misses:1}
TOOL get_grid_status     liveGrid {"zoneMoistureMm":{"Z-01":139.37898478566865}}
CACHE after:...grid...        world {version:1, entries:1, hits:1, misses:1}
```

`bun test tests/unit/parallel-rollup-cache.test.ts` → 6 pass / 0 fail confirms the unit-level first-miss/then-hit contract independently.

## How to fix

1. Give `getFieldStatus.invoke` the context argument and include `liveGridSummary(field, context)` plus `rollupCacheStats(context.rollupCache)` in each row, so the documented warm path becomes real.
2. Cache the quality layer (see stage 5 fix) and return cache stats in the same tool payload so a hit/miss is observable before `end_phase`.
3. Keep `createRollupCache`/`cachedZoneMean` internals — the memo mechanics themselves pass both unit and dispatcher probes.

See findings F3, F4, and F6 in [findings-and-fixes.md](findings-and-fixes.md).

## Anchors

`lat.md/spatial-realism.md#Parallel determinism and caching`, `lat.md/design-decisions.md#Resource discipline`, `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache`, `#cachedZoneMean`, `#rollupCacheStats`, `src/farmbench/tools/registry/observability.ts#liveGridSummary`.
