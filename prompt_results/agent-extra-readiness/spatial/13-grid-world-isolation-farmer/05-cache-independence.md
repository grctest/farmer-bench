# Stage 5 — Cache independence

## Question

Warm a zone mean in A; does B compute its own value rather than hitting A's entry?

## Intended contract (docs)

`lat.md/spatial-realism.md#Parallel determinism and caching` (line 23): `createRollupCache` memoizes zone means and `markRollupDirty` invalidates them without changing math. `lat.md/design-decisions.md#Resource discipline` (line 53): "createRollupCache scopes memo state per world." `lat.md/testing.md#Determinism and parallelism` (line 29) says `tests/unit/parallel-rollup-cache.test.ts` guards that invalidation never changes math.

## What works

- **The live reader uses the session cache.** `observability.ts#liveGridSummary:433-440` calls `cachedZoneMean(context.rollupCache, ...)`, and `dispatcher.ts#invokeToolCore:1317` supplies `rollupCache: session.gridWorld.rollupCache`. So each session's reads populate its own memo.
- **Warming A does not touch B.** Probe: A's two reads grew A's `hits` 0→2 (`misses:1`, `entries:1`), while B's stats were byte-identical before and after A's reads. `sharedCache:false`. B's own later read hit B's own entry at version 1, having previously missed and computed its own zone mean from its own raster.
- **The unit suite confirms memo correctness:** `bun test tests/unit/parallel-rollup-cache.test.ts` → 6 pass / 0 fail; the "cached zone mean equals recompute, then hits without rescan" and "dirty bump forces exactly one recompute" tests pass.
- `cachedFieldRollup` (`rollup-cache.ts:136-153`) aggregates cached zone means through the same entry point, preserving the no-math-change contract when called.

## What is broken or missing for an AI agent

- **The agent cannot see cache hits/misses/version at all.** The `get_grid_status` payload has no cache counters, and `sessionOperatorTelemetry` reports the global cache (F1). The season probe: session misses 2, session hits 0, session bumps 1095 — but telemetry showed version 0, hits 0, misses 0, bumps 0 for the entire year. Cache independence is real in memory but unobservable on the public surface.
- **The cache key omits world identity** (`rollup-cache.ts#zoneKeyFor:97-103`, `` fieldId|zoneId|layer|v${version} ``). No live session leak today because caches are distinct objects, but the singleton fallback at `grid-tick.ts:530` makes a shared-cache collision possible for direct engine callers with equal seed/field/version.
- **`cachedFieldRollup` has no live production caller.** Grep over `src/` found only its definition (`rollup-cache.ts:136`) and its use inside the test file; `rollupCacheVersion` is likewise test-only. These are published memo helpers that an agent cannot reach and that no production path exercises.

## Fix

1. Add `cacheVersion`, `hits`, `misses`, `bumps` to the `get_grid_status` `liveGrid` payload from `context.rollupCache` and change `sessionOperatorTelemetry` to the session cache (F1).
2. Include `seed`/`worldId` in `zoneKeyFor` (Stage 3 fix 1).
3. Wire `cachedFieldRollup` into a live zone-read path (e.g. `get_zone_status` in `observability.ts`) or remove it; same decision for `rollupCacheVersion` once telemetry uses it.

## Evidence citations

`src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:112-129`, `#zoneKeyFor:96-104`, `#cachedFieldRollup:136-153`, `#createRollupCache:48-57`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:412-447`; `src/farmbench/runner/dispatcher.ts:1317`; `isolation-probe.ts` field `cacheIndependence`; `season-probe.ts` field `evidence`; `rollup-test.out`.
