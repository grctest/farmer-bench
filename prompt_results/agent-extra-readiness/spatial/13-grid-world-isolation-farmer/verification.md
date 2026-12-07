# Verification

## What verified

- Each `createSession` allocates a new `GridWorld` (`createGridWorld()`), and the tool context receives that world and its `rollupCache`.
- The store key is `${seed}::${fieldId}` and the store is a per-world `Map`, so equal seeds/fields in different worlds cannot collide.
- Rasters are per-world `Float32Array`s; no array is shared between worlds.
- `applyGridTickToState` calls `markRollupDirty(options.world?.rollupCache ?? globalRollupCache, ...)` once per tick, so the owning world's cache is invalidated at tick end.
- `cachedZoneMean` keys include `cache.scope`, `fieldId`, `zoneId`, `layer` and `version`; entries live in the cache's own `Map`.
- `get_grid_status` exposes `checksum`, `liveChecksum`, `cache.scope/version/bumps`, and per-zone moisture; operator telemetry exposes the session checksum and all live cache scopes.
- Committed tests cover two-world isolation (`tests/unit/p1-spatial-realism.test.ts`, `tests/unit/parallel-rollup-cache.test.ts`).

## What did not verify

- No live two-session probe, no `bun run farmbench smoke --seed 1`, no `bun test`, no bench script run. Runtime evidence is **not re-probed**.
- The 365-day isolation outflow is asserted from code paths and committed tests, not observed.

## rg queries used (scoped to src/farmbench)

- `cachedZoneMean|cachedFieldRollup|notifyZoneCommits|markRollupDirty|globalRollupCache|createRollupCache`
- `createGridWorld|GridWorld|applyGridTickToState|gridLiveChecksum`
- `resetGridTickStore|gridWorld.rollupCache|gridWorld.store`
- `rollupCache` in `runner/dispatcher.ts`, `tools/registry-types.ts`

## Evidence summary

| Claim | Evidence | Class |
|---|---|---|
| Per-session world | `dispatcher.ts:399`, `grid-tick.ts:296` | source-verified |
| Key namespacing | `grid-tick.ts:322`, per-world Map `grid-tick.ts:303` | source-verified |
| Tick scoped invalidation | `grid-tick.ts:1269` | source-verified |
| Cache scope in key | `rollup-cache.ts:124` | source-verified |
| Observability | `tools/registry/grid.ts:96-125`, `session-commit.ts:49-58` | source-verified |
| Two-world isolation | `tests/unit/p1-spatial-realism.test.ts:537-556` | committed-artifact |

## Fixed setup

seed 42, current ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
