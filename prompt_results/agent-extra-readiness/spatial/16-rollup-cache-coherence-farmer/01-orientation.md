# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see zone means, cache version and field quality before it acts?

## What works

- **source-verified** `get_grid_status` reports per-zone moisture means from `cachedZoneMean` and the cache stats (`version`, `entries`, `hits`, `misses`, `bumps`, `lastBumpReason`) from `rollupCacheStats(cache)` (`tools/registry/grid.ts:60-115`).
- **source-verified** `liveRollupCacheStats` exposes every registered scope (`world-N`) with the same counters (`rollup-cache.ts:217-236`), and the dispatcher attaches session spatial telemetry (`runner/dispatcher.ts:650-655`).
- **source-verified** field quality (`qDay`/`fieldQDay`) is persisted in `state.gridQuality` and reachable from the grid receipt and NAV.

## Gaps

- `get_field_status` itself does not publish a zone mean or the cache version; only the grid tool does. The agent must know to call two tools.

## Fix

- Add `zoneQuality: { qDayByZone, fieldQDay, cacheVersion }` to `get_field_status` from the persisted grid quality.
