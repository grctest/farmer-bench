# Stage 5 - Cache independence

Warm a zone mean in A; does B compute its own value rather than hitting A's entry?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status` -> `cachedZoneMean` |
| Registration/availability | via `tools/registry/grid.ts:71` |
| Handler | `cachedZoneMean(cache, entry.field, 'moistureMm', zone.id, strips)` |
| Engine mutation | memo only: `cache.entries.set(key, {value, version})` |
| Scheduler/Night caller | cache bumped at tick end (`grid-tick.ts:1269`) |
| Persisted state/invariants | cache never persisted; cannot change math/hashes |
| Observation/alert | cache `scope`, `version`, `bumps` in tool payload |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache` (line 54), `#cachedZoneMean` (line 133), `#zoneKeyFor` (line 117) |
| Evidence class | source-verified |

## Trace

Each world gets its own `RollupCache` from `createGridWorld()` -> `createRollupCache()`; its `entries` is a private `Map` and its `scope` is `world-N`. `cachedZoneMean` keys on `${cache.scope}|${fieldId}|${zoneId}|${layer}|v${version}` (`rollup-cache.ts:124`), so even if entries were shared the scope would disambiguate. A's warmed entry lives in A's Map; B's lookup misses, recomputes via `zoneMean`, and stores in B's Map. No cross-world hit is possible.

Result: **functional**.
