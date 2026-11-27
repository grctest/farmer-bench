# 2 — World creation

`createGridWorld()` gives each session an owned store and rollup cache rather than the module-global default.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#GridWorld:248-252` = `{store: Map<string,GridFieldEntry>, rollupCache: RollupCache}`; `#createGridWorld:255-259` builds a fresh empty store and a fresh cache via `createRollupCache()`; the module-global `gridStore:262` remains only as the fallback in `resolveStore:265-269` when no world is passed.
- `[SOURCE]` `src/farmbench/runner/dispatcher.ts#createSession:367-419` creates `const gridWorld = createGridWorld()` (`:391`), restores any supplied `options.gridSnapshots` into it (`:392-394`), and passes it into `catalogSystemOptions`/`createStandardSystems` (`:414`) so all tick systems use the session's world. `persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay:171` also creates a fresh world for replay.
- `[PROBE]` Two `createGridWorld()` calls produced caches with scopes `world-2` and `world-5` (distinct), while a third module-global cache (`world-1`) registered at import time remained separate.
- `[PROBE]` `bun test tests/unit/parallel-rollup-cache.test.ts` passed 6/6 (25 expects).

**Works:** session setup genuinely uses the factory, not the global store. **Broken for an agent:** it cannot see the created world's scope (stage 1). **`gridSnapshots` seam:** no production caller passes it (finding F2 in `findings-and-fixes.md`). **Fix:** wire a resume CLI path to `createSession(..., {gridSnapshots})` and expose the scope in telemetry.
