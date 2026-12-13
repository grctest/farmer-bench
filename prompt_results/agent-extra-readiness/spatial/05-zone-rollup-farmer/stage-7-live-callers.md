# Stage 7 — Live callers

Question: find live callers of `qDayRollup`, `zoneCropValues` and `rollupZoneScalars`; are any reached from a tick or scoring path, or only from tests?

| Helper | Live caller | Verdict |
| --- | --- | --- |
| `qDayRollup` | `grid-tick.ts:1070` in `closeNightChunks` ← `applyGridTickToState` ← agronomy tick (`agronomy.ts:2219`) | Live tick |
| `zoneCropValues` | `scoring.ts:1498` in `cropAssetValues` ← `computeNav`/`computeDetailedNav` ← `scoreFarmRun` | Live scoring |
| `rollupZoneScalars` | `field-zones.ts:557` in `describeFieldZones` ← `get_zones` tool | Live reader only, not settlement |
| `qDayForCell` | none | Dead |
| `createRollupCache` | `grid-tick.ts:311` (world default) and `tools/registry/grid.ts:71` (`cachedZoneMean`) | Live, memo-only |
| `cachedZoneMean` | `tools/registry/grid.ts:71`; rollup cache invalidation via `notifyZoneCommits` (`scheduler/index.ts`) | Live read cache |

## Notes

- `createRollupCache` scopes entries `world-N` and `markRollupDirty` bumps a version; a hit returns exactly what a fresh `zoneMean` would (`lat.md/design-decisions.md#Resource discipline`). Memoization changes cost, not weighting.
- `qDayForCell` is the only dead member of the rollup set.

## Assessment

The rollup and zone valuation are live in tick and scoring. Only `qDayForCell` is test-only, and `rollupZoneScalars` is a reader rather than a settlement input.

Runtime behavior: **not re-probed**.
