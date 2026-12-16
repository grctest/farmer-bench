# Findings and fixes — grid world isolation

Verdict **READY-WITH-GAPS**: worlds and rollup caches are per session, but two process-global
maps still leak between concurrent sessions.

## F1 [High] Zone-commit raster deltas are shared across sessions by field id

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#pendingZoneCommitDeltas` (:398-401), `#queueZoneCommitDelta` (:403-423), `#drainZoneCommitDeltas` (:425-436), drained in the Night close at :1586-1592; `#resetGridTickStore` clears it globally (:363-368). Sessions get their own world at `runner/dispatcher.ts:431`.
- **Why:** the key is only `fieldId::zoneId`, and every run reuses ids like `F-001`, so a zone commit in session A can be applied to session B's raster on B's next Night tick; B's checksum then differs for a reason outside B.
- **Fix:** store pending deltas on the owning `GridWorld` (or key by world identity), and drain only that world's rows.
- **Evidence:** source-verified (global Map + field-id key + per-session worlds).

## F2 [Medium] Last grid-tick stats are process-global

- **Where:** `grid-tick.ts#lastStats`/`lastGridTickStats`, read by `tools/registry/grid.ts:95-110`; reset globally by `resetGridTickStore`.
- **Why:** `get_grid_status` can report another session's last tick (LOD, qDay means, phase).
- **Fix:** keep stats on the `GridWorld` (`world.lastStats`) and read from the session's world.
- **Evidence:** source-verified.

## F3 [Low] Zone commits bump every live cache

- **Where:** `rollup-cache.ts#notifyZoneCommits` (:210-214) from `scheduler/index.ts:1192`.
- **Why:** session B's cache version changes because A committed; values stay correct (memo only), but cross-session interaction is observable.
- **Fix:** pass the owning cache/world into the hook.
- **Evidence:** source-verified.

## F4 [Low] WeakRef registry is never pruned

- **Where:** `rollup-cache.ts#liveCaches`/`liveRollupCaches` (:55-67).
- **Why:** the array grows with every cache ever created.
- **Fix:** prune dead refs when iterating.
- **Evidence:** source-verified.

## F5 [Low] Global store/cache fallback remains on production paths

- **Where:** `grid-tick.ts:349-357,1760` (`options.world?.rollupCache ?? globalRollupCache`).
- **Why:** a missing world silently shares process state.
- **Fix:** require the world on production entry points.
- **Evidence:** source-verified.

## Verified working

- **source-verified** each session creates its own `GridWorld` with a fresh store and rollup cache (`dispatcher.ts:431`; `grid-tick.ts:339-347`).
- **source-verified** rasters are per-entry typed arrays, never shared between worlds (`layers.ts:161-215`).
- **source-verified** cache keys include per-grid object identity and cache version, so zone means cannot collide across worlds (`rollup-cache.ts:111-125,153-170`).
- **source-verified** the tick bumps the session's own cache at tick end (`grid-tick.ts:1755-1763`).
