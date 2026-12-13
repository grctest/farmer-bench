# Stage 2 — Warm the cache

Question: read a zone mean through the cached entry point; does it miss once and then hit at the current version?

## What the source shows

- `cachedZoneMean` (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:166-183`) builds a key from scope, grid identity, field id, geometry, zone id, layer, strip set and `v<version>` (`rollup-cache.ts:138-155`). On a miss it increments `misses`, computes `zoneMean`, stores `{ value, version }`. On a hit with the same version it increments `hits` and returns the value.
- Each world starts with an empty cache at version 0 (`createRollupCache`, `rollup-cache.ts:57-70`; `createGridWorld` passes a fresh one, `src/farmbench/engine/spatial/grid-tick.ts:305-315`).
- The only live reader is `get_grid_status` (`src/farmbench/tools/registry/grid.ts:71-90`). It calls `cachedZoneMean` per zone for `moistureMm` with the strips from `zoneStripsForField`.

So a first read misses and stores; an immediate second read at the same version hits, unless something bumped the version in between.

## Verdict

**PASS** for the memo semantics on the one reader that exists. The scope is per run (per world object), not the global singleton, in the session path.
