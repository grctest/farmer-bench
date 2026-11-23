# Stage 2 — World creation

## Question

Does each session get its own world via the factory rather than the module-global store?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 17) and `lat.md/design-decisions.md#Resource discipline` (line 53) both state that `createRollupCache` "scopes memo state per world" and that `GridWorld`/`createGridWorld` give each run an owned world. `lat.md/architecture.md#Run lifecycle` says session creation is where the run is bound.

## What works

- The live caller exists and is on the production path: `src/farmbench/runner/dispatcher.ts#createSession:360` calls `createGridWorld()` at line 382, restores any replay records into *that* world (383–385), passes `gridWorld` into `StandardSystemOptions` (405), and stores it on `ToolSession` (410). This is the factory, not the module-global `gridStore` (`grid-tick.ts:192`).
- `createGridWorld` (`grid-tick.ts#createGridWorld:185-189`) defaults its argument to `createRollupCache()` and returns a fresh `Map` for `store`. Probe from two `createRun({seed:'1',rulesetId:'realism_v1',spatial:{cellM:1}})` sessions: `distinctWorlds:true`, `distinctCaches:true`, `cacheIsGlobal:false`.
- The world is threaded all the way to the tick and the tool boundary: `dispatcher.ts#createSession:405` → `src/farmbench/engine/systems.ts#createStandardSystems:163-167` → `src/farmbench/engine/agronomy.ts#createAgronomySystem:1273-1277` → `grid-tick.ts#applyGridTickToState:673` (`options.world`); and `dispatcher.ts#invokeToolCore:1316-1317` supplies `gridWorld` and `rollupCache` to every handler via `ToolInvocationContext` (`registry-types.ts:35-38`). The grid tick therefore mutates the session's world and cache, not the global default.
- The world's `store` and `rollupCache` are carried by batch rollback snapshots: `src/farmbench/runner/session-snapshot.ts:90,130-136` clones/clears `session.gridWorld.store` and clears `session.gridWorld.rollupCache.entries` — a second live consumer of the per-session objects.

## What is broken or missing for an AI agent

- The factory is invisible to the agent: no tool returns a world id or a `created` fact (Stage 1). The guarantee exists in `ToolSession` but cannot be asserted through `get_grid_status`.
- A fallback path still permits global sharing: `applyGridTickToState` uses `globalRollupCache` whenever `options.world` is undefined (`grid-tick.ts:529-532`), and `liveGridSummary` returns `null` in that case. Direct engine callers (tests, bench) therefore share the singleton; only dispatcher sessions are isolated. This is a latent, not a live-session, leak.
- `notifyZoneCommits` (`rollup-cache.ts:168-172`) has no session parameter, so the scheduler cannot target the world the session owns (Stage 6 / F2).

## Fix

1. Give `GridWorld` a stable `worldId` and surface it through `get_grid_status` (Stage 1 fix 1).
2. Make `applyGridTickToState` require a world for realism runs (throw or allocate on first use) instead of silently bumping `globalRollupCache`, so no realism path can fall back to the singleton.
3. Thread `session.gridWorld` into `createSchedulerSystem` so `notifyZoneCommits` can target the owner's cache (F2).

## Evidence citations

`src/farmbench/runner/dispatcher.ts#createSession:360-415`, `#invokeToolCore:1308-1318`; `src/farmbench/engine/spatial/grid-tick.ts#createGridWorld:185-189`, `#applyGridTickToState:673-679`, `#resolveStore:195-199`; `src/farmbench/engine/systems.ts:162-168`; `src/farmbench/engine/agronomy.ts:1273-1277`; `src/farmbench/runner/session-snapshot.ts:90,130-136`; `isolation-probe.ts` field `worldCreation`.
