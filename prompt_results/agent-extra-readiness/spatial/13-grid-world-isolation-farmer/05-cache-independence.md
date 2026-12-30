# 05 — Cache independence

## Question

Warm a zone mean in A; does B compute its own value rather than hitting A's
entry?

## Design docs

- `lat.md/spatial-realism.md#Parallel determinism and caching` — "sharded Night
  close must be bit-identical... Cache hits are memo-only and cannot change
  engine math or hashes"; `cachedZoneMean` and `cachedFieldRollup` are keyed by
  cache scope, field, zone, layer and dirty version; `notifyZoneCommits` bumps
  live world-scoped caches.

## Source trace

- `createRollupCache(scope?)`
  (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:49–63`) creates a
  fresh cache per call with a unique `world-N` scope. `createGridWorld`
  supplies one per world (`grid-tick.ts:355–362`).
- `zoneKeyFor` (`rollup-cache.ts:146–169`) builds:
  `cache.scope | grid identity + field id + geometry | zoneId | layer | strips | v<version>`.
  The grid identity is per-`FieldGrid` via a `WeakMap`
  (`gridIdentityFor`, lines 132–139).
- `cachedZoneMean` (`rollup-cache.ts:174–190`) recomputes via `zoneMean` on a
  miss and stores `{value, version}`.
- Live production reader: `tools/registry/grid.ts:73` in `liveGridSummary` for
  `get_grid_status` (zone moisture means).
- `cachedFieldRollup` (`rollup-cache.ts:227–247`) and `staleZoneMean`
  (`rollup-cache.ts:198–218`) are exported but have no production caller
  (tests only) — see F-06.

## Probe (seed 1)

After A's raster was mutated (moisture `+10`):

```text
directA: 138.1965549727075
warmA1:  138.1965549727075
warmA2:  138.1965549727075
warmB1:  138.19643151591737
warmB2:  138.19643151591737
cacheA: {version:4, entries:1, hits:1, misses:1, bumps:4}
cacheB: {version:4, entries:1, hits:1, misses:1, bumps:4}
separateCaches: true
```

B computed its own original-world mean rather than reusing A's post-mutation
entry; each cache recorded its own miss then hit.

## What works

- Each world owns a separate cache object, so normal session reads cannot hit
  another world's entries by construction.
- Even if a cache object were shared, the key includes scope and field-grid
  identity, so equal `seed::fieldId` grids in different worlds cannot collide.
- `markRollupDirty` only touches the passed cache and clears its entries while
  keeping one stale generation (`rollup-cache.ts:88–103`).

## What is broken or missing

- **F-04 (Low):** the scheduler's zone-commit hook (`notifyZoneCommits`,
  `rollup-cache.ts:260–265`, called at `scheduler/index.ts:1197` with only a
  count) bumps **every** live world cache, not just the committing world. No
  stale values are served, but this is cross-session cache churn.
- **F-06 (Low):** `cachedFieldRollup` and `staleZoneMean` have no live caller;
  the docs name `cachedFieldRollup` as a reader path, so the promised field
  rollup memo is not actually wired.
- **F-08 (Low):** `get_grid_status` only exposes `cache.scope`, `version` and
  `bumps`; hits/misses/entries/staleEntries are not visible to the agent,
  reducing the observability of cache independence.

## Fix

- Pass the committing `GridWorld` through `notifyZoneCommits` and invalidate
  only that world's cache (F-04).
- Either wire `cachedFieldRollup` into a real field readout/scoring consumer or
  stop documenting it as live; delete or document `staleZoneMean` (F-06).
- Include full `rollupCacheStats(cache)` in the `liveGrid.cache` payload (F-08).
