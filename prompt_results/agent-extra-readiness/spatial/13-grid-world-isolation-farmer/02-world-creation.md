# Stage 2 — World creation

**Question (prompt §3.2 / §4):** does each run get its own world via the factory rather than the
module-global store? Find `createGridWorld`'s live caller.

## Intended design (committed-doc)

- `lat.md/spatial-realism.md#Grid truth`: `GridWorld` and `createGridWorld` give each run an owned
  world keyed by `seed::fieldId` with its own rollup cache.
- `lat.md/architecture.md#Run lifecycle`: `createRun` builds opening state; the dispatcher binds a
  session over that run.
- `lat.md/design-decisions#Resource discipline`: `createRollupCache` assigns a `world-N` scope so
  two sessions cannot share stale zone means.

## Live caller chain (source-verified)

```
runner/dispatcher.ts#createSession (409)
  → runner/dispatcher.ts:431  const gridWorld = createGridWorld()
      → engine/spatial/grid-tick.ts#createGridWorld (349-357)
          → default arg createRollupCache()  (rollup-cache.ts#createRollupCache 44-57)
              → unique scope world-N, empty entries Map, version 0
          → store: new Map<string, GridFieldEntry>()  (per-world, not gridStore)
  → systemOptions.gridWorld = gridWorld (dispatcher.ts:455)
      → engine/systems.ts#createStandardSystems → engine/agronomy.ts agronomy system
          → applyGridTickToState(..., { world: options.gridWorld }) (agronomy.ts:2261-2265)
  → session.gridWorld = gridWorld (dispatcher.ts:460)
      → toolContext.gridWorld / toolContext.rollupCache (dispatcher.ts:1546-1547)
```

A second live caller exists for replay: `persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay`
creates a fresh `createGridWorld()` (`grid-snapshots.ts:238`) and restores entries into it.

## What works (source-verified)

- `createGridWorld(rollupCache = createRollupCache())` returns a new object literal with its own
  `store` Map and its own `rollupCache` (`grid-tick.ts:349-357`). It does **not** touch the
  module-global `gridStore` (`grid-tick.ts:360`).
- `createRollupCache()` increments `nextCacheScope` and returns a fresh `entries: Map` with
  `scope: world-N` (`rollup-cache.ts:44-57`). No `globalRollupCache` reuse on this path.
- Both session creation and replay allocate through the factory; no production caller bypasses it
  by calling `ensureFieldGrid`/`applyGridTickToState` with no world except the documented legacy
  fallback path (see F5).

## What is broken or missing

- **Global fallback remains reachable.** `resolveStore(world)` returns `world?.store ?? gridStore`
  (`grid-tick.ts:363-367`) and `applyGridTickToState` falls back to `globalRollupCache` when no world
  is passed (`grid-tick.ts:1853-1857`). Any caller that omits `world` shares one process-global
  store and cache. The production dispatcher/agronomy chain always passes it, so this is a latent
  trap (F5), not an active agent-facing breach.
- **No explicit construction observability at session start.** See Stage 1: the world/cache identity
  is not emitted until a raster entry is allocated.

## How to fix

- Make `GridWorld` carry an explicit `id`/`seed` field and require it on all production entry points
  (remove the `?? gridStore` / `?? globalRollupCache` fallbacks or gate them behind a clearly named
  `legacyNoWorld` option).
- Emit the world id/cache scope in session-start telemetry even before the first tick.

**Findings:** F5, F6.
