# Grid-world-isolation farmer — readiness audit index

Scope: one narrow systems lens — **do run-scoped grid worlds keyed by seed/field keep concurrent sessions' rasters and rollup caches isolated?** Verdict: **PASS on isolation mechanics**. Two worlds created from `createGridWorld()` had distinct scopes, keyed rasters, independent checksums and isolated cache version bumps (all runtime-probed). The suspected shared-cache leak is **absent** — the cache key includes `cache.scope`. Gaps: spatial telemetry (checksum/cache stats/scopes) reaches operator/season results but not the agent's `get_observation`, and `createSession`'s `gridSnapshots` option has no production caller.

## Probe setup (all probes actually run)

`PATH=/workspace/.bun/bin:$PATH`, `FARMBENCH_DATA_DIR=/tmp/opencode/probe-b21`, Bun 1.4.5. `[SOURCE]` = direct read; `[PROBE]` = executed.

| Probe | Command | Observed |
|---|---|---|
| Seed smoke | `bun run farmbench smoke --seed 1` | 4 phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…` |
| Two worlds | inline bun: `createGridWorld()` ×2 + `ensureFieldGrid` with `seed:'1'`, field `F-001` | scopes `world-2` / `world-5`; checksums equal before mutation |
| Raster independence | mutate world A's `moistureMm[0] = 99` | A checksum changed, B checksum unchanged; distinct `GridFieldEntry` objects at the same `seed::fieldId` key |
| Cache independence | `markRollupDirty(worldA.rollupCache,'probe')` | A version `0→1`, bumps `1`, reason `probe`; B version `0`, bumps `0` |
| Key check | `gridEntryFor('1','F-001',worldA) !== gridEntryFor('1','F-001',worldB)` | `true` |
| Tests / bench | `bun test tests/unit/parallel-rollup-cache.test.ts`; `bun scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --workers 0,1,2,4` | 6 pass, 25 expects; `determinism 0/1/2/4/8 identical: true (hash a5888f60)` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about world/cache ownership.
2. [World creation](02-world-creation.md) — factory vs module-global store.
3. [Key isolation](03-key-isolation.md) — `seed::fieldId` keys across worlds.
4. [Raster independence](04-raster-independence.md) — mutation/checksum probe.
5. [Cache independence](05-cache-independence.md) — distinct scopes, keys, version bumps.
6. [Dirty signalling](06-dirty-signalling.md) — scoped invalidation on ticks and zone commits.
7. [Disposal](07-disposal.md) — dropping a world reference.
8. [Evidence and settlement](08-evidence-and-settlement.md) — probe vs test evidence.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Medium** — spatial telemetry (live checksum, `rollupCache.version/bumps`, scopes) reaches `sessionOperatorTelemetry` (`dispatcher.ts:540-570`) and season results but the agent's `get_observation` payload receives only `rounds` (`tools/tool-codes.ts:114-129`); the agent cannot see its own world/cache identity.
2. **Medium** — `createSession`'s `gridSnapshots` option (the resume/replay hook that restores into a fresh world) has no production caller; grep finds only the definition at `dispatcher.ts:250,392`.
3. **Low** — `globalRollupCache` remains a fallback when a grid tick is called without a `world` (`grid-tick.ts:666`); safe for single-run legacy calls but a world-less concurrent caller would share it — documented as "module-global cache exists only for scheduler's one-line hookup" (`lat.md/spatial-realism.md:29`), which the source does not strictly enforce.

## Documentation grounding

Read all non-test `lat.md/*.md` docs plus root `README.md`. Anchors: `lat.md/spatial-realism.md#Grid truth:15-21`, `#Parallel determinism and caching:23-29`, `lat.md/architecture.md#Run lifecycle:17-23`, `lat.md/design-decisions.md#Resource discipline:67-73`, `lat.md/tool-plumbing.md#Grid observability tool`.
