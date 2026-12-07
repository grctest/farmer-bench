# Stage 2 - Warm the cache

Read a zone mean through the cached entry point; does it miss once and then hit at the current version?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status` |
| Registration/availability | via `tools/registry/grid.ts:71` |
| Handler | `cachedZoneMean` |
| Engine mutation | memo only |
| Scheduler/Night caller | invalidated at tick end |
| Persisted state/invariants | never persisted |
| Observation/alert | `hits`/`misses` counters (stats) |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean` (line 133) |
| Evidence class | source-verified; unit test `tests/unit/parallel-rollup-cache.test.ts:56-64` |

## Trace

First call at version V: key miss -> `cache.misses += 1`, compute `zoneMean`, store `{value, version: V}` (`rollup-cache.ts:147-155`). Second call at the same version: key hit with `hit.version === cache.version` -> `cache.hits += 1`, return stored value (`rollup-cache.ts:148-151`). A bump changes the key's `v` suffix and clears entries, forcing a miss.

Result: **functional**.
