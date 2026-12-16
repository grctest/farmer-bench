# Stage 7 — Live callers

Question: do readers use the cached entry point, or bypass it and read `qDayRollup`/`zoneMean` directly?

## What works

- **source-verified** `cachedZoneMean` has one live reader: `tools/registry/grid.ts:72` (grid status moisture means).
- **source-verified** `markRollupDirty` is called from the live grid tick (`grid-tick.ts:1759`) and `notifyZoneCommits` (`rollup-cache.ts:210-214`) from the scheduler hook (`scheduler/index.ts:1192`).
- **source-verified** the settlement path calls `qDayRollup` directly (`grid-tick.ts:1421`) and `zoneMean` is used internally by `cachedZoneMean` and by resampling helpers (`layers.ts:248-270`).

## Gaps

- `cachedFieldRollup` has no live caller (only `tests/unit/parallel-rollup-cache.test.ts:97-108`).
- The engine's settlement bypasses the cache entirely, so the cache's correctness is only observable through the status tool.

## Fix

- Decide the cache's purpose: if it is a settlement optimization, call it from the Night close; if it is observability-only, say so in `lat.md/spatial-realism.md#Parallel determinism and caching` and delete the unused helper.
