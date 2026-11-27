# 5 — Cache independence

Caches are per-world and keyed with the cache scope; the suspected cross-world memo leak does not exist.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache:54-67` increments `nextCacheScope` and assigns `scope: scope ?? 'world-N'`; `#zoneKeyFor:117-125` builds `` `${cache.scope}|${fieldId}|${zoneId}|${layer}|v${version}` `` — the world scope **is** in the key, contrary to the prompt's suspected "field/zone/layer/version only, no world id". `#cachedZoneMean:133-156` hits only within that cache object.
- `[SOURCE]` `liveCaches: WeakRef<RollupCache>[]` (`:49`) is a registry for invalidation, not a shared value store: `notifyZoneCommits:196-200` calls `markRollupDirty` on every live cache (version bump only), never copying entries between caches. `createRollupCache` instances are owned by their worlds (`grid-tick.ts:256`); `globalRollupCache:188` is a separate singleton used only when no world is passed (`grid-tick.ts:666`).
- `[PROBE]` Initial versions were 0 in both worlds. After `markRollupDirty(worldA.rollupCache,'probe')`: A `version 0→1`, `bumps:1`, `lastBumpReason:'probe'`; B `version:0`, `bumps:0`. Cache scopes were `world-2` and `world-5`.
- `[PROBE]` `cachedZoneMean` has a live reader (`tools/registry/grid.ts:60`) but `cachedFieldRollup` has none; `bun test tests/unit/parallel-rollup-cache.test.ts` passed 6/6.

**Works:** no shared memo values; invalidation is scoped to the cache object passed in. **Broken for an agent:** cache version/bumps/scopes are operator-only (stage 1); an agent cannot detect a stale mean. **Fix:** publish `rollupCacheStats(session.world.rollupCache)` in `get_observation` and `get_grid_status`.
