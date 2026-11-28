# Stage 6 — Dirty signalling

`src/farmbench/engine/spatial/parallel/rollup-cache.ts#markRollupDirty:89-95` bumps `version` and `bumps`, sets `lastBumpReason`, and clears only the passed cache's entries. `[SOURCE]`

## Live callers

- `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:665-668` → `markRollupDirty(input.world?.rollupCache ?? globalRollupCache, 'grid-tick:${fieldId}')`. The world-scoped branch is used on the normal dispatcher path. `[SOURCE]`
- `#notifyZoneCommits:196-199` iterates `liveRollupCaches()` (WeakRef registry, `:70-77`) and bumps every live world-scoped cache on a real zone commit. `[SOURCE]`

## F3 seam

The `?? globalRollupCache` fallback at `:666` means a direct engine call without `options.world` shares the singleton with every other world-less call. The probe did not exercise that path; it is source-verified only. `lat.md/spatial-realism.md#Parallel determinism and caching:29` overstates the global cache as scheduler-only.

## Verdict

PASS on the normal path; LOW finding F3 on the fallback.
