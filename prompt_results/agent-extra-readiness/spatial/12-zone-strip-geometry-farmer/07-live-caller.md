# Stage 7 — Live caller

Question: find the live caller of the strip builder; do Night close and zone means actually consume these strips?

## What the source shows

- `zoneStripsForField` has two live callers:
  1. `closeNightChunks` (`src/farmbench/engine/spatial/grid-tick.ts:982-986`), reached from `applyGridTickToState` at Night for cropped fields (`grid-tick.ts:1210-1214`);
  2. `get_grid_status`'s `liveGridSummary` (`src/farmbench/tools/registry/grid.ts:67`).
- `closeNightChunks` caches the built zone cell lists on the entry by zone signature `id:acres|...` (`grid-tick.ts:974-1005`), so the walk is not repeated every Night.
- `zoneMean` is reached through `cachedZoneMean` (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:166-183`), which `get_grid_status` uses for zone moisture (`registry/grid.ts:67-90`); `qDayRollup` is called directly by `closeNightChunks` (`grid-tick.ts:1070`).

## Verdict

**PASS for liveness.** The strips are consumed by both the Night close and an agent-facing read, and the cache key tracks zone id/acres. The geometry caveat from `02-proportional-mapping.md` applies to every consumer.
