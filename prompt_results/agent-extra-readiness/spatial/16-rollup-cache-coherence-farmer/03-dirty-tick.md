# Stage 3 — Dirty tick

Question: force a cell quality change and a real tick; does the cache version bump and old entries clear?

## What the source shows

- `markRollupDirty(cache, reason)` does `version += 1`, `bumps += 1`, `entries.clear()` (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:92-99`).
- At tick end, `applyGridTickToState` calls it on `options.world?.rollupCache ?? globalRollupCache` **only when `rasterChanged`** (`src/farmbench/engine/spatial/grid-tick.ts:1349-1355`). `rasterChanged` is set when `updateDirtyChunks` returns true, i.e. the dirty set was non-empty (`grid-tick.ts:1300-1325`).
- Zone commits broadcast through `notifyZoneCommits(committedZones)` (`src/farmbench/engine/scheduler/index.ts:1169`), which marks **every** live cache dirty (`rollup-cache.ts:223-231`).

## Gaps

- **Night close does not bump.** `closeNightChunks` rewrites `qDay` (`grid-tick.ts:1043-1047`) and the Night branch continues before `updateDirtyChunks` (`grid-tick.ts:1210-1260`), so `rasterChanged` stays false and the cache is not invalidated even though a raster changed. The comment at `grid-tick.ts:1347-1348` ("a clean or Night tick leaves a warmed zone mean valid") is only true for the moisture layer; it is false for `qDay`.
- **Broadcast invalidation.** A zone commit in session A bumps session B's cache version and clears B's entries (`rollup-cache.ts:223-231`), so a "dirty tick" in one run dirties all runs.

## Verdict

**Partial.** Dirty M/A/E ticks do bump and clear the owning world's cache; Night quality writes do not, and zone commits bump caches they do not own.
