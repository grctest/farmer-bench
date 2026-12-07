# Stage 2 - World creation

Trace session setup; does each run get its own world via the factory rather than the module-global store?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | session creation (`createSession`) |
| Registration/availability | every dispatcher session |
| Handler | `const gridWorld = createGridWorld();` |
| Engine mutation | none at creation; `gridWorld` threaded into systems and tools |
| Scheduler/Night caller | `applyGridTickToState(..., { world: options.gridWorld })` at `agronomy.ts:2208` |
| Persisted state/invariants | world is not persisted; snapshots are (`snapshotSessionGrid`) |
| Observation/alert | telemetry reports the world's cache scopes |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/runner/dispatcher.ts:399`, `src/farmbench/engine/spatial/grid-tick.ts#createGridWorld` (line 296) |
| Evidence class | source-verified |

## Trace

`createSession` calls `createGridWorld()` once per session and stores it as `ToolSession.gridWorld` (`dispatcher.ts:264`, `:399`). `createGridWorld` returns `{ store: new Map(), rollupCache: createRollupCache() }` (`grid-tick.ts:296-300`). The world is passed to `createStandardSystems` (`dispatcher.ts:423`) and to the agronomy system, which forwards it to `applyGridTickToState` (`agronomy.ts:2208-2212`). The module-global `gridStore` (`grid-tick.ts:303`) and `globalRollupCache` (`rollup-cache.ts:188`) remain only as defaults for direct engine calls and legacy tests. Sessions created with `options.gridSnapshots` restore records into the new world (`dispatcher.ts:400-402`).

Result: **functional** - per-run world creation via the factory.
