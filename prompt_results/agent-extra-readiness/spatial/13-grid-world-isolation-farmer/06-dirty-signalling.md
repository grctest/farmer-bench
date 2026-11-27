# 6 — Dirty signalling

A grid tick bumps only the owning world's cache version; zone commits bump every live world's version without touching math.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:665-668` calls `markRollupDirty(input.world?.rollupCache ?? globalRollupCache, 'grid-tick:<fieldId>')` after dirty-chunk writes. `input.world` flows from `applyGridTickToState:809-835` ← `agronomy.ts:1652` ← session systems (`dispatcher.ts:414`), so a real session tick targets its own cache.
- `[SOURCE]` `src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty:89-95` bumps `version`/`bumps`, sets `lastBumpReason`, and clears `entries` on the **passed-in** cache only. `notifyZoneCommits:196-200` deliberately iterates `liveRollupCaches()` because a zone commit changes raster truth in the owning world; it still only bumps versions (memo invalidation), never engine state or hashes.
- `[PROBE]` Stage-5 probe confirmed a single-world version bump with the other world untouched. `[SOURCE]` Live `notifyZoneCommits` caller: `src/farmbench/engine/scheduler/index.ts:1012` after per-zone commits.
- `[SOURCE]` `lat.md/spatial-realism.md#Parallel determinism and caching:29` says "notifyZoneCommits bumps every live world-scoped cache on a real zone commit, keeping session caches from sharing stale means"; the source matches.

**Works:** invalidation is scoped and versioned; no math or hash changes. **Broken for an agent:** no tool exposes `version`/`bumps`/`lastBumpReason`, so a stale-read investigation cannot be performed through the public surface. **Fix:** add these to `get_grid_status` and a read-only `get_rollup_cache_stats` tool.
