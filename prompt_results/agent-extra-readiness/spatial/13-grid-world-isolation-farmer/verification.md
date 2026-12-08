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

## Enhancement pass

Re-verified in place against current `src/farmbench` (no bash, no bun, no dispatcher).

- **Re-verified (source-verified):** per-session world creation (`runner/dispatcher.ts:399-402`,
  `grid-tick.ts:296-300`); world threading (`dispatcher.ts:423-428`, `agronomy.ts:2208-2212`);
  key namespacing (`grid-tick.ts:322-324`, `:306-310`); owning-world tick invalidation
  (`grid-tick.ts:1269-1273`); zone-commit broadcast (`rollup-cache.ts:196-200`,
  `scheduler/index.ts:1096`); WeakRef registry (`rollup-cache.ts:47-77`); cache scope in keys
  (`rollup-cache.ts:117-125`); telemetry (`tools/registry/grid.ts:95-130`,
  `runner/session-commit.ts:49-58`, `runner/dispatcher.ts:608-621`); stale citation owners
  (`tools/registry/grid.ts:134-138`); module-global stats leak (`grid-tick.ts:273-279`,
  `:1273`, `tools/registry/grid.ts:95, 115-120`).
- **Could not be re-verified:** the live two-session probe, `bun run farmbench smoke --seed 1`,
  `bun test`, the parallel bench, and the 365-day isolation outflow (runtime not re-probed).
  Committed tests were treated as committed-artifact only.
- **Read/grep queries used:** `grep cachedZoneMean|cachedFieldRollup`, `grep zoneMean(|cachedZoneMean`,
  `grep resetGridTickStore`, `grep lastNightClosed`, `grep gridWorld|rollupCache|createGridWorld`,
  `grep lastGridTickStats`, plus direct reads of `spatial/grid-tick.ts:240-483, 1049-1277, 1330-1436`,
  `spatial/parallel/rollup-cache.ts`, `spatial/grid.ts:280-369`, `tools/registry/grid.ts:60-131`,
  `runner/dispatcher.ts:392-431, 600-629`, `runner/session-commit.ts:40-69`,
  `scheduler/index.ts:1020-1129`, `lat.md/spatial-realism.md`, `lat.md/spatial-internals.md`.
- **Evidence classes:** source-verified for every claim in this pass; committed-artifact: the
  original report's test citations (not re-run); runtime-probed and historical: none.
