# Verification

## Evidence setup

- Seeds: 1 and 2. Ruleset: `realism_v1`. Opening: canonical standard.
  Horizon: 365 days.
- Runtime: **not re-probed**. No `bun test`, no check chain, no model provider.
  Evidence class: `source-verified` only.
- No file outside this target folder was modified.

## What was verified (source)

- Per-world grid truth and cache: `spatial/grid-tick.ts#createGridWorld:310-318`,
  `resolveStore:324-329`; `parallel/rollup-cache.ts#createRollupCache:57-77`,
  `zoneKeyFor:138-164`, `cachedZoneMean:166-182`, `gridIdentityFor:124-136`.
- Dirty invalidation: `grid-tick.ts:1352-1356`,
  `scheduler/index.ts:1169`, `rollup-cache.ts#markRollupDirty:92-101`,
  `#notifyZoneCommits:223-229`.
- Session caches: `runner/dispatcher.ts:547-556`, `660-690`, `1635-1665`;
  `runner/session-commit.ts:27-59`, `session-snapshot.ts:54-63`.
- Registry memoization: `catalog/loader.ts:145`, `182-198`, `202-219`, `324`;
  `catalog/validate.ts:20`; `runner/tool-validation.ts:51`;
  `tools/input-schema-fallbacks.ts:688`, `701-718`;
  `engine/enabling-tool-integrity.ts:93-131`; `engine/facade.ts:42`, `319-329`;
  `persistence/statement-cache.ts`.
- RNG caches: `core/rng.ts:126`, `140-199`, `174`, `201-257`, eviction
  `245-252`.
- Canonical cache: `core/canonical.ts:16`, `39-46`, `120-131`.
- The shared global: `engine/machinery-system.ts:129-141`, `264`, `896-917`.
- Unpruned registry: `rollup-cache.ts:49-54`, `71-78`.
- Unbounded promise cache: `runner/scenario-library.ts:849-865`.

## What was not verified

- No two sessions were run interleaved at runtime; isolation conclusions come
  from key construction and object ownership.
- The equipment-view overwrite was not observed; it follows from the global
  write at system construction and the catalog-keyed system cache.
- No memory growth was measured.

## Search queries used

- `rg -n "^let |^const .*new Map|^const .*new Set|new WeakMap" src/farmbench/engine src/farmbench/runner src/farmbench/core src/farmbench/tools src/farmbench/persistence src/farmbench/catalog`
- `rg -n "globalRollupCache|cachedZoneMean\\(" src/farmbench`
- `rg -n "markRollupDirty|notifyZoneCommits" src/farmbench`
- `rg -n "activeEquipmentView|registerEquipmentView" src/farmbench`
- `rg -n "Cache\\b" src/farmbench/engine src/farmbench/runner src/farmbench/core`
- `rg -n "structuredClone|catalogHash" src/farmbench/engine/facade.ts`

## Evidence summary

All seed-scoped caches are correctly keyed and bounded; grid truth and roll-up
means are per world. One catalog-scoped mutable global is shared across sessions,
plus two legacy/registry growth issues and one unbounded promise cache.
Verdict: **Mostly isolated** - Medium 1, Low 3.
