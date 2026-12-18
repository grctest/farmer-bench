# Grid world and rollup cache

## What the design promises

- `lat.md/spatial-internals.md#Cell addressing and hashing`: every stochastic draw is
  keyed by `(stream, day, phase, index)` and cross-chunk reductions visit ids in sorted
  order; `lat.md/spatial-realism.md#Parallel determinism and caching`: cache hits are
  memo-only and cannot change engine math or hashes.
- `lat.md/design-decisions.md#Resource discipline`: `createRollupCache` scopes memo
  state per world; a dirty bump drops entries without touching engine math.
- `lat.md/runner-internals.md#Observation and result caching`: observation caches are
  identity-keyed with bounded eviction.

## What the code does (source-verified)

- `src/farmbench/runner/dispatcher.ts#createSession` (431) allocates
  `createGridWorld()` per session and stores it on `ToolSession.gridWorld`; tool
  context passes `gridWorld` and `rollupCache` (1546-1547).
- `src/farmbench/engine/spatial/grid-tick.ts#createGridWorld` (349-357) returns a new
  `Map` store, a new `RollupCache` and world-local stats. `#applyGridTickToState`
  (1570+) uses `options.world` for the store (through `resolveStore`, 363-367), for
  the pending-delta drain (1697, 1818) and for the rollup bump (1855).
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache` (44-57)
  assigns a unique `world-N` scope and registers a `WeakRef`. `#zoneKeyFor`
  (125-145) keys on `cache.scope`, a process-local `FieldGrid` identity, field id,
  `rows x cols @ cellM`, strip rectangles, and `v<version>`.
  `#cachedZoneMean` (153-170) returns a hit only when `hit.version === cache.version`;
  a miss recomputes `zoneMean` once and stores it. `#markRollupDirty` (79-85) bumps
  and clears. `#notifyZoneCommits` (210-214) bumps every live cache on a real commit.
- Observation caching is a `WeakMap<FarmState, ...>` keyed by state identity plus a
  key over every option that changes output (`src/farmbench/engine/observe.ts`, 782+;
  `lat.md/runner-internals.md#Observation and result caching`), bounded to 16.

## Runtime probe

One opening run (seed 1) ticked into three separate worlds:

- `gridEntryFor` objects differ between worlds; rollup scopes `world-2` and `world-3`
  differ; rollup cache objects differ.
- A cached zone mean was primed in world A, a raster cell was then mutated, and world
  B's cache returned the *original* mean (B did not see A's bytes). Re-reading A
  returned its stale hit; after `markRollupDirty(A)` it recomputed to the mutated
  value. This is exactly the documented memo contract: hits are stale only inside the
  owner cache until its version bumps, and never leak across scopes.

## Verdict

PASS. A zone mean computed in one world cannot answer for another world's strips, and
invalidation is version-driven. The one caveat is the separately queued zone-commit
delta, which is not part of this cache and is covered in
[02-process-global-maps.md](02-process-global-maps.md).
