# Stage 4 - Re-read

Does the next read recompute the changed zone mean instead of returning the stale value?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status` |
| Registration/availability | via grid tool |
| Handler | `cachedZoneMean` |
| Engine mutation | memo only |
| Scheduler/Night caller | after bump |
| Persisted state/invariants | key includes version |
| Observation/alert | new value in `zoneMoistureMm` |
| Ledger/NAV | none |
| Source symbol | `rollup-cache.ts#zoneKeyFor` (line 117), `#cachedZoneMean` (line 133) |
| Evidence class | source-verified |

## Trace

After a bump the key is `${scope}|${field}|${zone}|${layer}|v${newVersion}`, which cannot match an old entry (old entries also cleared). The read misses, recomputes `zoneMean` from current raster bytes, and stores at the new version (`rollup-cache.ts:140-155`). A stale value cannot be returned across a version change.

Result: **functional**.
