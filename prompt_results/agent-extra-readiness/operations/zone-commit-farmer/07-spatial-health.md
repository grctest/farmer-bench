# Stage 7 — Spatial health

Question: does the committed zone change spatial health as documented, once only?

## What works

- **source-verified** `scheduler/index.ts:1186-1192` calls
  `spatial/parallel/rollup-cache.ts#notifyZoneCommits(committedZones)` once per advance pass with the count of zones committed in that pass; the cache bump drops stale zone means so the next scouting/soil-test/observation read recomputes once (memo-only).
- **source-verified** `rollup-cache.ts#markRollupDirty` and `notifyZoneCommits` never touch engine state or hashes; they only invalidate memo entries, as `lat.md/spatial-realism.md#Parallel determinism and caching` states.
- **source-verified** the actual spatial-health writers are the field scalars updated by `applyProportionalFieldEffect` and `applyZoneDECommit`, which are what rollups read.

## Gaps

- `notifyZoneCommits` is called with a count, not the committed zone ids, so the cache cannot invalidate selectively; it drops every live world cache. That is safe but coarse.

## Fix

- Pass `readonly string[]` zone ids (or `{ fieldId, zoneIds }`) so only the affected scope is dropped; keep the wholesale bump as fallback for `world-*` caches.
