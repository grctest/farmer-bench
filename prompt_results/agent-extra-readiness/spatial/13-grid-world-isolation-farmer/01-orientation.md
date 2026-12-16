# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see which world and rollup cache its session owns before it acts?

## What works

- **source-verified** `get_grid_status` reports the session's live grid: `cellM`, stored and live checksum, per-zone moisture means, LOD state and `rollupCache` stats (`rollupCacheStats(cache)` where `cache = context.rollupCache`, `tools/registry/grid.ts:49-115`).
- **source-verified** the cache carries a `scope` (`world-N`) and `version`/`bumps`/`lastBumpReason` (`rollup-cache.ts:44-57,88-104`), which the tool surfaces.
- **source-verified** `sessionSpatialTelemetry` (`runner/session-commit.ts`) returns the session world's checksum, cache stats and all live scopes, and the dispatcher attaches it to status/commit payloads (`runner/dispatcher.ts:650-655`).

## Gaps

- There is no world id on the observation itself; the scope name is the only identity, and `liveRollupCacheStats` lists every world in the process, so an agent can see other sessions' scopes.

## Fix

- Add a stable `worldId`/`sessionId` to the grid status payload and filter the cache stats to the caller's scope (with a separate operator view for all scopes).
