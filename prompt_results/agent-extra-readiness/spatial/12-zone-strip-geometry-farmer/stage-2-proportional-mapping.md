# Stage 2 — Proportional mapping

With zones of 70/30 acres, do strip row counts track the acreage shares rather than splitting
cells evenly?

**Verdict: Functional.** Row counts come from `usableRows * weight / weightTotal`, so 70/30
acreage yields a 70/30 row split (within rounding), not an even split.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `zoneStripsForField` (`grid-tick.ts:356-407`). |
| Reachable | Live from `closeNightChunks` (`grid-tick.ts:908`) and `get_grid_status` (`registry/grid.ts:67`). |
| Executed | Every Night close and every grid-status read. |
| Effective | `exact[i] = usableRows * weights[i] / weightTotal` (`:376-378`). |
| Observable | strip `rows` per zone. |
| Settled | Used to build per-zone cell lists. |
| Repeatable | Deterministic. |

## Stage trace

- **Handler:** `zoneStripsForField`.
- **Engine mutation:** none (pure).
- **Scheduler/Night caller:** `closeNightChunks`.
- **Persisted state/invariants:** strips cached in `entry.zoneIndexCache` keyed by
  `zone.id:acres` (`grid-tick.ts:902-931`).
- **Observation/alert:** `get_grid_status`.
- **Ledger/NAV:** indirectly via zone means.
- **Source symbols:** `grid-tick.ts#zoneStripsForField`.
- **Evidence class:** source-verified.
