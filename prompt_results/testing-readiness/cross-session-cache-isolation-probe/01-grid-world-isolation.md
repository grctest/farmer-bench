# Surface 1: grid-world isolation

Objective 1 - a zone mean computed in one grid world never answers for another
world's strips.

## Intended behaviour

`lat.md/spatial-internals.md`: grid truth is run-scoped; roll-up caches are
memoized per world and invalidated by dirty chunks. `lat.md/
design-decisions.md`: identity is a cache key, never an authority.

## Source evidence

- A `GridWorld` owns its own store and cache:
  `src/farmbench/engine/spatial/grid-tick.ts#createGridWorld:310-318`
  (`store: new Map()`, `rollupCache: createRollupCache()`, `lastStats: []`).
- Sessions create one world each: `src/farmbench/runner/dispatcher.ts#createSession:389-490`
  calls `createGridWorld()` and threads it into every system option and into
  `ToolSession.gridWorld`.
- The roll-up cache key is fully qualified:
  `src/farmbench/engine/spatial/parallel/rollup-cache.ts#zoneKeyFor:138-164`
  joins `cache.scope`, a grid key (`gridIdentityFor(field)` + field id +
  `rows x cols @ cellM`), zone id, layer, the strip rectangle set and the dirty
  `version`. `cachedZoneMean:166-182` also re-checks `hit.version ===
  cache.version`.
- `gridIdentityFor:124-136` assigns a process-unique id per `FieldGrid` object
  through a `WeakMap`, so two worlds with the same field id and geometry cannot
  share an entry.
- `createRollupCache:57-77` gives every cache a unique scope even when the
  caller passes none.

## Assessment

**Pass.** With two interleaved sessions, each has its own world, store, cache
instance and field objects; a key can never collide across them. The only
shared default is the module-global store used when no world is passed
(`resolveStore:324-329`), covered as LOW-1 in
[findings-and-fixes.md](findings-and-fixes.md) because direct engine calls
(not sessions) can still share it.

Runtime not re-probed.
