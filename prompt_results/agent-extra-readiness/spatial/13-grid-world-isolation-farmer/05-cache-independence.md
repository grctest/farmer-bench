# Stage 5 — Cache independence

**Question (prompt §3.5 / §4):** warm a zone mean in A; does B compute its own value rather than
hitting A's entry? Is `cachedZoneMean` keyed field/zone/layer/version only, with no world id, and are
there any live readers?

## Intended design (committed-doc)

- `lat.md/spatial-realism.md#Parallel determinism and caching`: `cachedZoneMean` and
  `cachedFieldRollup` keyed by cache scope, field, zone, layer and dirty version; cache hits are
  memo-only and cannot change engine math.
- `lat.md/design-decisions#Resource discipline`: `createRollupCache` assigns `world-N` scope so two
  sessions cannot share stale zone means; `notifyZoneCommits` bumps dirty version on committed zones.

## Source-verified behavior

- **Fresh cache per world:** `createGridWorld`'s default `createRollupCache()` gives a unique scope
  and empty `Map` (`rollup-cache.ts:44-57`). Live caller chain verified in Stage 2.
- **Key contains world id:** `rollup-cache.ts#zoneKeyFor` joins `[cache.scope, gridKey, zoneId,
  layer, stripKey, v${version}]` (`rollup-cache.ts:125-145`, scope at :142). `gridKey` includes a
  per-`FieldGrid` object identity via `gridIdentityFor` (`rollup-cache.ts:39, 111-117`), `fieldId`
  and geometry. So an entry warmed in A cannot be hit by B even with identical field/zone/layer/
  version. The suspected "field/zone/layer/version only, no world id" seam is **not present**.
- **Live reader exists:** `tools/registry/grid.ts#liveGridSummary` calls `cachedZoneMean(cache,
  entry.field, 'moistureMm', zone.id, strips[zone.id])` (`grid.ts:69-80`). The cache passed is the
  session's `context.rollupCache` supplied by `dispatcher.ts:1547`. This is a real agent-visible
  reader, not a dead helper.
- `markRollupDirty(cache, reason)` bumps only the passed cache's `version`/`bumps`, records
  `lastBumpReason`, and clears only its `entries` (`rollup-cache.ts:79-85`).
- Test source (not run): `tests/unit/parallel-rollup-cache.test.ts:145-153` asserts a
  `markRollupDirty` on A does not bump B — consistent with the scoped implementation.

## What is broken or missing

- **`cachedFieldRollup` has no live caller in `src/`.** Defined at `rollup-cache.ts:177-194`, its
  only references are in the unit test (`:90-110`) and its own doc comment. The lat.md doc says it
  is a cache seam; per the prompt's rule, a published helper with no live caller is a defect to
  record (F7).
- **`rollupCacheVersion` has no live caller in `src/`** (definition at `:70-72`; only tests use it).
- **Cross-world bump via `notifyZoneCommits`:** this hook is live (Stage 6) and bumps every live
  cache, so B's version changes when A commits a zone. Values stay correct (memo-only) but the
  version/bumps telemetry is not session-private (F4).
- `liveRollupCaches()` iterates a `WeakRef[]` that is never pruned (`rollup-cache.ts:34-39, 60-67`);
  dead refs are skipped but the array grows with every cache ever made (F5).

## How to fix

- Wire `cachedFieldRollup` into a live reader (e.g. whole-field rollup in `get_grid_status`) or mark
  it explicitly as a test-only/private helper; same for `rollupCacheVersion`.
- Apply F4 (scope `notifyZoneCommits` to the owning cache) and prune dead `WeakRef`s during
  `liveRollupCaches()`.

**Findings:** F4, F5, F7. (Suspected seam "no world id in key" is **resolved** — see
[findings-and-fixes.md](findings-and-fixes.md#suspected-seams-that-are-not-present-in-this-checkout).)
