# Grid world and rollup cache

## What the design promises

- `lat.md/spatial-realism.md#Grid truth`: `GridWorld` gives each run an owned world keyed by `seed::fieldId` with its own rollup cache; `createGridWorld` allocates an empty world.
- `lat.md/spatial-realism.md#Parallel determinism and caching`: cache hits are memo-only and cannot change engine math or hashes; `notifyZoneCommits` bumps every live world-scoped cache on a real zone commit.

## What the code does (source-verified)

- `src/farmbench/runner/dispatcher.ts#createSession` (431) calls `createGridWorld()` per session and stores it on `ToolSession.gridWorld`; tool context passes `gridWorld` and `rollupCache` (1546-1547).
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts`: `createRollupCache(scope?)` defaults to a unique `world-N` scope and registers a `WeakRef` in `liveCaches`; entries are keyed by `[scope, gridKey, zoneId, layer, stripKey, v<version>]`. `markRollupDirty` bumps the version, and `notifyZoneCommits` bumps every live cache (conservative invalidation - a bump only forces recompute).
- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` bumps the world cache once at tick end with reason `tick:<phase>:<day>`.
- `cachedZoneMap`/`cachedFieldRollup` hits are memo-only: a miss recomputes `zoneMean` once and stores it.

## Verdict

PASS. A zone mean computed in one world cannot answer for another world's strips: the scope is part of the key, and a dirty bump drops entries rather than returning stale means. The `WeakRef` registry means dead sessions' caches can be collected.
