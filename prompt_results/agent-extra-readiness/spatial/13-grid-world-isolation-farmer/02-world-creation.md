# 02 — World creation

## Question

Trace session setup; does each run get its own world via the factory rather
than the module-global store?

## Design docs

- `lat.md/architecture.md#Run lifecycle` — `createRun` builds the opening state;
  sessions own the interaction surface.
- `lat.md/spatial-realism.md#Grid truth` — `GridWorld` and `createGridWorld`
  "give each run an owned world keyed by `seed::fieldId` with its own rollup
  cache".

## Source trace

1. `src/farmbench/runner/dispatcher.ts#createSession` line 443:
   `const gridWorld = createGridWorld();`
2. The same session passes `gridWorld` into `createStandardSystems`
   (`dispatcher.ts:468`, `473`/`479`).
3. `src/farmbench/engine/systems.ts#createStandardSystems` lines 256–258 pass
   `gridWorld` into `createAgronomySystem(10, { gridWorld })`.
4. `src/farmbench/engine/agronomy.ts:1284` accepts `options.gridWorld`, and
   line 2467 calls
   `applyGridTickToState(..., { world: options.gridWorld })`.
5. `src/farmbench/engine/spatial/grid-tick.ts#createGridWorld` (line 355)
   returns `{ store: new Map(), rollupCache: createRollupCache(), lastStats: [] }`.
6. `resolveStore(world)` (`grid-tick.ts:369–373`) uses `world.store` when a
   world is supplied and falls back to the module-global `gridStore` (line 366)
   only when it is not.
7. The session captures the same `gridWorld` in its tool context
   (`dispatcher.ts:1586–1587`), so `get_grid_status` and the tick read the same
   session-owned store.

## Probe (seed 1)

Two sessions created from the same seed `1`:

```text
sameWorldObject: false
sameStoreObject: false
sameRollupCacheObject: false
scopeA: world-2
scopeB: world-3
globalStoreHasEntryBeforeTick: false
globalStoreHasEntryAfterTick: false
```

Both sessions had `seed::fieldId` entries in their own stores, while the
module-global store stayed empty.

## What works

- Each session gets a distinct world, store and rollup cache through the
  factory.
- The session tick system set is bound to that world; the module-global store
  is not used by the session path.
- Direct `endPhase(run)` (without session systems) does retain the legacy
  module-global fallback, but season/interactive CLI paths use `createSession`
  (`season/attempt.ts:510`, `runner/play.ts:116`, etc.).

## What is broken or missing

- The world owns its store and cache, but the **pending zone-commit delta
  queue** used by scheduled zone work is process-global and unscoped; that is
  the F-01 leak (see [03-key-isolation.md](03-key-isolation.md) and
  [findings-and-fixes.md](findings-and-fixes.md)).

## Fix

- Keep `createGridWorld` as the single factory; additionally thread the
  session's `gridWorld` (or seed) into `applyZoneDECommit` /
  `queueZoneCommitDelta` so no grid-write path falls back to a shared queue.
