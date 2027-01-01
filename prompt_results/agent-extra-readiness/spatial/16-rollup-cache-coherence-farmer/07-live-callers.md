# Stage 7 — Live callers

**Question:** do readers use the cached entry point, or do they bypass it and
read `qDayRollup` / `zoneMean` directly?

## Live-caller inventory (non-test `src/`)

| Symbol | Live caller(s) | Observable effect |
|---|---|---|
| `parallel/rollup-cache.ts#createRollupCache` | `spatial/grid-tick.ts#createGridWorld` (line 356), module `globalRollupCache` (line 252) | one cache per session world; starts at version 0 |
| `parallel/rollup-cache.ts#markRollupDirty` | `spatial/grid-tick.ts#applyGridTickToState` (line 1868) | version bump + entry clear on dirty ticks |
| `parallel/rollup-cache.ts#cachedZoneMean` | `tools/registry/grid.ts#liveGridSummary` (line 73) | `get_grid_status.liveGrid.zoneMoistureMm` per zone |
| `parallel/rollup-cache.ts#cachedFieldRollup` | **none** (tests only) | — |
| `parallel/rollup-cache.ts#staleZoneMean` | **none** (tests only) | — |
| `parallel/rollup-cache.ts#rollupCacheVersion` | **none** (tests only) | — |
| `parallel/rollup-cache.ts#rollupCacheStats` | `tools/registry/grid.ts` (line 98), `runner/session-commit.ts` (line 49) | `get_grid_status.liveGrid.cache`, operator telemetry |
| `parallel/rollup-cache.ts#notifyZoneCommits` | `scheduler/index.ts` (line 1197) | bumps every live cache after a zone commit |
| `parallel/rollup-cache.ts#liveRollupCacheStats` | `runner/session-commit.ts#sessionSpatialTelemetry` | all live cache scopes in operator telemetry |
| `spatial-nutrients-spray-health.ts#qDayRollup` | `spatial/grid-tick.ts#closeNightChunks` (line 1489) | writes `state.gridQuality.fields[f].qDay` / `qDayByZone` |
| `spatial/grid-tick.ts#applyGridTickToState` | `engine/agronomy.ts` (grid tick system) | runs the grid tick + Night close per phase |
| `spatial/layers.ts#zoneMean` | only inside `rollup-cache.ts#cachedZoneMean` (line 188) | no direct reader bypass |

## Findings

1. **The quality/NAV path bypasses the cache entirely.** `qDayRollup` reads
   per-cell `qDay` from the raster; NAV reads `state.gridQuality`. The memo is
   only consulted for `get_grid_status.zoneMoistureMm`. That is safe (no stale
   quality can reach NAV) but means the stated "rollup cache keeps field
   quality and NAV honest" claim is vacuous for quality.
2. **Published helpers with no live caller:** `cachedFieldRollup`,
   `staleZoneMean`, `rollupCacheVersion`. The doc comment on `cachedZoneMean`
   ("Scouting / soil-test / observation readers must call this") names readers
   that do not exist; `observation.ts#spatialView` uses `fieldMean` directly.
3. **`notifyZoneCommits` is not session-scoped:** it bumps every live cache in
   the process (`liveRollupCaches()`), so a zone commit in one session
   invalidates another session's memo. Correctness-safe, extra misses only.

## Verdict for this stage

**Partial.** No reader bypasses the cache with a direct `zoneMean` read, but
the cache has one narrow consumer and three dead exports; quality/NAV never
touches it.

## Fix

- Wire a cached quality reader or delete `cachedFieldRollup` / `staleZoneMean`
  from the public surface (`knip` / `unused-exports` baseline already tolerates
  them; tests are their only callers).
- Scope `notifyZoneCommits` to the committing session's cache (pass a
  `RollupCache` or `GridWorld` into the scheduler hook) so one session's commit
  does not evict another session's warm entries.
- Correct the `cachedZoneMean` doc comment and the matching `lat.md` sentence.

## Implementation status (2027-01-01)

**Fixed.** `cachedFieldRollup` / `staleZoneMean` / `cachedZoneQDayMean` are
live callers in `tools/registry/grid.ts`; `rollupCacheVersion` is consumed by
`rollupCacheStats`; `notifyZoneCommits(commits, target)` scopes invalidation to
the committing session's cache (`scheduler/index.ts`); the `cachedZoneMean` doc
comment and `lat.md/spatial-realism.md` now state the real consumers and the
cache-independent engine/NAV path (F1, F5, F7). Evidence: probe 1/2/3 +
`rollup-cache-coherence.test.ts` ("zone-commit invalidation is session scoped").
