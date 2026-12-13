# Stage 2 — World creation

Question: trace session setup; does each run get its own world via the factory rather than the module-global store?

## What the source shows

- `createSession` calls `const gridWorld = createGridWorld();` for every session and restores any supplied grid snapshots into it (`src/farmbench/runner/dispatcher.ts:410-413`).
- That world is placed on the session (`gridWorld`, `dispatcher.ts:434-439`) and injected into the standard systems via `StandardSystemOptions.gridWorld` → `createAgronomySystem(10, { gridWorld })` (`src/farmbench/engine/systems.ts:187-191`).
- `createGridWorld(rollupCache = createRollupCache())` allocates a fresh `Map` store, a fresh cache and its own `lastStats` (`src/farmbench/engine/spatial/grid-tick.ts:305-315`).
- The module-global `gridStore` and `globalRollupCache` remain only as the fallback for direct engine calls with no world (`grid-tick.ts:318-330`, `rollup-cache.ts:205-215`).

## Verdict

**PASS.** Every live dispatcher session owns a distinct world; the globals are not used by the session path.
