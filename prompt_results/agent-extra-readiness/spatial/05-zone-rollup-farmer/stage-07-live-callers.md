# Stage 7: Live callers

Are `qDayRollup`, `zoneCropValues` and `rollupZoneScalars` reached from a tick or scoring
path, or only from tests?

| Helper | Live caller | Reached from | Status |
| --- | --- | --- | --- |
| `qDayRollup` | `closeNightChunks` (`grid-tick.ts:996`) | agronomy Night tick | Live |
| `zoneCropValues` | `cropAssetValues` (`scoring.ts:1197`) | NAV / `scoreFarmRun` | Live |
| `rollupZoneScalars` | `describeFieldZones` (`field-zones.ts:557`) | `get_zones` tool | Live |
| `cachedZoneMean` | `liveGridSummary` (`tools/registry/grid.ts:71`) | `get_grid_status` tool | Live |
| `qDayForCell` | none | — | **Dead** (ZR-01) |

## Trace

- Registration/availability: all symbols exported.
- Engine mutation: `qDayRollup` writes `gridQuality`; the others are readers.
- Scheduler/Night caller: `closeNightChunks` runs in the Night branch of
  `applyGridTickToState` (`grid-tick.ts:1135`).
- Source symbol: as in the table.
- Evidence class: source-verified (`rg` over `src/farmbench`).

No documented rollup helper is test-only except `qDayForCell`.
