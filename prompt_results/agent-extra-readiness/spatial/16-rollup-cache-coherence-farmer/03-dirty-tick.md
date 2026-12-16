# Stage 3 — Dirty tick

Question: forcing a cell quality change and a real tick, does the cache version bump and old entries clear?

## What works

- **source-verified** `markRollupDirty(cache, reason)` increments `version` and `bumps`, sets `lastBumpReason`, and clears `entries` (`rollup-cache.ts:79-85`).
- **source-verified** `applyGridTickToState` calls it on the session world's cache whenever the tick actually changed rasters (`rasterChanged`, `grid-tick.ts:1755-1763`), so a worked/rain/hail tick invalidates.

## Gaps

- **Night zone-commit deltas change rasters without setting `rasterChanged`.** In the Night branch, `applyZoneCommitDeltas` runs with `markDirty: false` and its return is ignored (`grid-tick.ts:1586-1592`), while `rasterChanged` is only set from the M/A/E update paths (`:1691,1734`). A warmed memo of an affected layer could therefore survive a real raster write. Today only `moistureMm` is read through the cache and zone deltas do not touch moisture, so the stale value is latent.

## Fix

- Set `rasterChanged = true` when the Night zone-delta application changes any layer (or bump the cache explicitly after draining deltas).
