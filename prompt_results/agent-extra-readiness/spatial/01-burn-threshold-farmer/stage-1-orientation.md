# Stage 1: Orientation

Does observation expose per-cell nutrient/spray state and `cellM`, or only whole-field scalars?

Verdict: **Partially exposed.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | `get_zone_detail` returns grid geometry (`cellM`, `widthCells`, `heightCells`, `totalCells`) and paged cells (`cellIdx`, `zoneId`) — `tools/registry/observability.ts:1274-1328`. |
| Reachable | Yes | `get_grid_status` is phase `'*'`, read-only (`tools/registry/grid.ts:134-145`). |
| Executed | source-verified | Handler builds rows from `liveGridSummary` (`tools/registry/grid.ts:48-131`). |
| Effective | Partial | Exposes `qDayByZone`, `fieldQDay`, zone moisture, LOD warning. Does **not** expose per-cell N/P/K, spray deposit, or `nutrientQByZone`. |
| Observable/recoverable | Partial | A burn is visible only indirectly as a low `qDayByZone` after a Night close; there is no per-cell burn flag. |
| Settled/durable | n/a | Read-only read. |
| Repeatable/economical | Yes | Paged, capped at 25 rows. |

## Per-stage trace

- Tool/schema: `get_zone_detail`, `get_grid_status` (`gridToolEntries`, order 1.7).
- Registration/availability: `observe` domain, phase `'*'`.
- Handler: `observability.ts:1240-1330`; `grid.ts:145-254`.
- Engine mutation: none (read-only).
- Scheduler/Night caller: n/a.
- Persisted state/invariants: reads `field.gridRef` and `state.gridQuality`.
- Observation/alert: `liveGridSummary` reads `lastGridTickStats()` (`grid.ts:95`), so `qDayByZone` is only populated after the most recent Night close; an M/A/E tick resets stats with empty maps (`grid-tick.ts:1254-1267`).
- Ledger/NAV: no direct read; `qDay` reaches NAV through `zone-nav.ts:38-68`.
- Source symbol: `tools/registry/grid.ts#liveGridSummary`, `tools/registry/observability.ts#observabilityToolEntries`.
- Evidence class: source-verified.

The agent can discover that a 1 m grid exists and can read recently closed zone quality, but cannot inspect the per-cell nutrient or spray state that produced it before deciding to apply fertilizer.
