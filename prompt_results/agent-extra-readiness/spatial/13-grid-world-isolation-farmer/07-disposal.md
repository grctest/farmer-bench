# Stage 7 — Disposal

Question: drop one world and confirm the other still ticks without stale or shared state.

## What the source shows

- A world is disposed by dropping its reference: `GridWorld` holds a `Map`, a cache and stats (`src/farmbench/engine/spatial/grid-tick.ts:305-315`); `resetGridTickStore(world)` clears an explicit world's map and stats (`grid-tick.ts:334-340`).
- The rollup-cache registry keeps only `WeakRef`s (`rollup-cache.ts:70-78`), so a dropped world's cache can be collected.
- **Leak 1:** the `liveCaches` array of WeakRefs is never pruned; dead refs accumulate for the process lifetime (`rollup-cache.ts:56-60`, `73-77`).
- **Leak 2:** `resetGridTickStore(world)` also assigns the module-global `lastStats = []` even when a world is passed (`grid-tick.ts:334-340`), so disposing one world clears another session's global-view stats.
- **Leak 3:** `nextCacheScope` and `nextGridIdentity` are process-global counters (`rollup-cache.ts:56-58`); agent-visible `cache.scope` values depend on creation order, not on the run.
- Session rollback restores only its own `session.gridWorld` (`src/farmbench/runner/session-snapshot.ts:141-148`), so no cross-world restore exists.

## Verdict

**Partial.** Dropping a world is safe for the remaining world's state, but registry growth and the global-stats side effect are real disposal defects.
