# Stage 7 — Live caller

Find the live caller of the strip builder; do Night close and zone means actually consume these
strips?

**Verdict: Functional.** Two live callers: `closeNightChunks` (Night quality rollup and the zone cell index cache) and `get_grid_status` (observability).

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `zoneStripsForField` (`grid-tick.ts:356`). |
| Reachable | `grid-tick.ts:908`, `tools/registry/grid.ts:67`. |
| Executed | Every Night and every grid-status read. |
| Effective | strips drive `cellsByZone` → `qDayRollup`. |
| Observable | per-zone means, moisture. |
| Settled | `gridQuality.qDayByZone`. |
| Repeatable | deterministic. |

## Stage trace

- **Handler:** `closeNightChunks`, `liveGridSummary`.
- **Engine mutation:** `gridQuality` seam.
- **Scheduler/Night caller:** agronomy Night tail.
- **Persisted state/invariants:** `zoneIndexCacheKey/zoneIndexCache` on the entry.
- **Observation/alert:** `get_grid_status`.
- **Ledger/NAV:** `zoneCropValues` reads `qDayByZone`.
- **Source symbols:** `grid-tick.ts#zoneStripsForField`, `grid-tick.ts#closeNightChunks`, `tools/registry/grid.ts#liveGridSummary`.
- **Evidence class:** source-verified.

Note: `layers.ts#zoneMean` is only reachable through `cachedZoneMean` from `get_grid_status`
(`rollup-cache.ts:153`); the Night close computes zone `q_day` means with its own cell lists and
`qDayRollup`, not `zoneMean` (F12-05).
