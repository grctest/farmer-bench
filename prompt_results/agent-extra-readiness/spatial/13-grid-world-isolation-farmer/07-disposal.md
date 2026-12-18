# Stage 7 — Disposal

**Question (prompt §3.7):** drop one world and confirm the other still ticks without stale or shared
state.

## Intended design (committed-doc)

- `lat.md/spatial-realism.md#Grid truth`: worlds are disposed by dropping the reference.
- `lat.md/spatial-realism.md#Parallel determinism and caching`: caches tracked in a `WeakRef`
  registry; a version bump clears entries but never engine state.

## What works (source-verified)

- `GridWorld` is a plain object holding its own `store: Map` and `rollupCache`
  (`grid-tick.ts:340-346`). Dropping the session reference releases the store Map for GC.
- The cache registry uses `WeakRef` (`rollup-cache.ts:37, 55`), the grid identity map uses `WeakMap`
  (`rollup-cache.ts:39`), and `pendingZoneCommitDeltasByWorld` uses `WeakMap` (`grid-tick.ts:415-418`),
  so world-keyed state does not pin worlds alive.
- `resetGridTickStore(world)` clears the world's store, its world-scoped pending deltas and its
  `lastStats` without touching another world's store (`grid-tick.ts:373-380`).

## What is broken or missing

- **No live disposal hook.** `resetGridTickStore` has no caller in `src/` (definition only; used in
  tests). The dispatcher has no `disposeSession` step; session teardown is implicit GC. That is
  acceptable for GC-managed Maps but not for the process-global seams below.
- **Global pending deltas outlive a disposed world.** Production queues zone-commit deltas to
  `pendingZoneCommitDeltas` (Stage 4). If session A is dropped with undrained deltas, they remain in
  the global map; a later session B (same seed/field) drains them into B's raster. This is the
  disposal-specific manifestation of F1.
- **Global store and cache fallback persist for process lifetime.** `gridStore` (`grid-tick.ts:360`),
  `globalRollupCache` (`rollup-cache.ts:202`) and `pendingZoneCommitDeltas` are never cleared in
  production. They remain empty for rasters (worlds always used) but the pending-delta map is live.
- **`WeakRef[]` never pruned.** `liveRollupCaches()` only skips dead refs (`rollup-cache.ts:60-67`);
  the array grows with every cache ever created, including disposed worlds' caches (F5).
- **`pendingZoneCommitDeltasBySeed` is a strong `Map<string, …>`** (`grid-tick.ts:419-422`); if a
  caller ever passes a seed scope, those entries are never GC'd. No live caller currently does.

## How to fix

- Add `disposeSessionWorld(session)` that calls `resetGridTickStore(session.gridWorld)` and clears
  that world's pending deltas; call it from the dispatcher/session-manager teardown path.
- Complete the F1 fix so production never uses the global pending map; then a disposed world's
  undrained deltas cannot reach a successor.
- Prune dead refs in `liveRollupCaches()` (e.g. filter/splice during iteration).

**Findings:** F1, F5.
