# Stage 2 — World creation

Question: does each run get its own world via the factory rather than the module-global store?

## What works

- **source-verified** `runner/dispatcher.ts#createSession` calls `createGridWorld()` for every session (`dispatcher.ts:431`) and stores it on the session (`gridWorld`).
- **source-verified** `createGridWorld(rollupCache = createRollupCache())` returns a fresh `Map` store, a fresh cache (with a new `world-N` scope) and its own stats array (`grid-tick.ts:339-347`).
- **source-verified** every grid operation in a session receives `options.world` from the session (e.g. `applyGridTickToState(..., { world })`), so `resolveStore(world)` returns the session store (`grid-tick.ts:349-357`).
- **source-verified** `lat.md/spatial-realism.md#Grid truth` states each run owns a world keyed by `seed::fieldId` with its own rollup cache.

## Gaps

- The module-global `gridStore` remains as a fallback for callers without a world (tests, direct engine calls), and the global cache is used at `grid-tick.ts:1760` when `options.world` is absent.

## Fix

- Make `world` required on production entry points (or log/throw when the global fallback is used), keeping it optional only for tests.

## Evidence

source-verified.
