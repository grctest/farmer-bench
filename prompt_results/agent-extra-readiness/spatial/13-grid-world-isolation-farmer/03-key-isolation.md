# Stage 3 — Key isolation

## Question

Do rasters key by `seed::fieldId` so equal seeds in different worlds cannot collide?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 17): worlds are "keyed by `seed::fieldId` with its own rollup cache". `lat.md/design-decisions.md#Determinism first` (lines 9–11) requires seed-addressed isolation for every stochastic path.

## What works

- The key is a literal template at `src/farmbench/engine/spatial/grid-tick.ts#storeKey:210-213`: `` `${seed}::${fieldId}` ``. All store access funnels through it: `ensureFieldGrid:298`, `gridEntryFor:357`, `snapshotFieldGrid:919`, `restoreFieldGrid:959`, `encodeFieldDelta:1006`, and `gridMoistureMean:885`.
- The seed used is the run's own seed: `dispatcher.ts#invokeToolCore:1314` passes `seed: session.run.seed`; the tick receives the same seed (`agronomy.ts:1273`), so two `--seed 1` sessions address the same key *within their own `Map`s* but not across worlds.
- The probe made this concrete: two sessions on seed `1`, field `F-001`; after one tick each, `gridEntryFor('1','F-001',sA.gridWorld)` and `gridEntryFor('1','F-001',sB.gridWorld)` both resolved, and `sA.gridWorld.store.size === sB.gridWorld.store.size === 1`. Mutating A's entry left B's entry and digest `b3d52505` unchanged (Stage 4), confirming the equal-seed entries are distinct objects.
- `resetGridTickStore(world?)` (`grid-tick.ts:205-208`) clears the passed world's store, not the global one, so disposal/reset is also keyed to the owner.

## What is broken or missing for an AI agent

- The cache key is **not** world-scoped: `src/farmbench/engine/spatial/parallel/rollup-cache.ts#zoneKeyFor:96-104` builds `` `${fieldId}|${zoneId}|${layer}|v${version}` `` with no seed or world id (prompt's suspected seam). Today no live leak occurs because each session owns its `RollupCache` instance; but the global fallback at `grid-tick.ts:530` and the singleton `globalRollupCache` (`rollup-cache.ts:161`) mean two direct-engine runs with the same seed/field/version would share both the map and the key. An agent cannot detect this from `get_grid_status`.
- Key identity is not surfaced: no tool returns the store key `1::F-001`, so the agent cannot confirm that its raster lives under the expected key. This is a documentation/observability gap rather than a collision.

## Fix

1. Add `seed`/`worldId` to `zoneKeyFor` (`rollup-cache.ts:97-103`) — `` `${seed}|${fieldId}|${zoneId}|${layer}|v${version}` `` — so even a mistakenly shared cache cannot collide.
2. Return the resolved store key (`1::F-001`) from `get_grid_status` via `liveGridSummary` (`observability.ts:442-447`).
3. Enforce the world parameter on realism ticks (Stage 2 fix 2) to remove the singleton fallback.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#storeKey:210-213`, `#ensureFieldGrid:286-349`, `#gridEntryFor:352-358`, `#resetGridTickStore:205-208`; `src/farmbench/engine/spatial/parallel/rollup-cache.ts#zoneKeyFor:96-104`, `#globalRollupCache:161`; `src/farmbench/runner/dispatcher.ts:1314`; `isolation-probe.ts` fields `worldCreation.worldKeysSameSeedField`, `rasterIndependence`.
