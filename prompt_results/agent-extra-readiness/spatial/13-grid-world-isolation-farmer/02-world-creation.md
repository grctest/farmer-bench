# Stage 2 — World creation

`src/farmbench/engine/spatial/grid-tick.ts#createGridWorld:255-259` returns `{store: new Map(), rollupCache: createRollupCache()}` — a private store and a uniquely scoped cache per call. `[SOURCE]`

## Live caller

`src/farmbench/runner/dispatcher.ts#createSession:394` calls `createGridWorld()` for every session and passes it to `createStandardSystems` as `gridWorld` (`:417`). The module-global `gridStore:262` remains the fallback for direct engine calls and legacy tests only. `[SOURCE]`

## Probe [RUNTIME]

Two `createGridWorld()` calls produced caches with scopes `world-4` and `world-5` — distinct. A world-B lookup for a world-A entry returned `undefined`.

## Verdict

PASS — each session owns its world via the factory, not the module-global store.
