# Stage 4 — Headland exclusion

When zone acres total less than field acres, are the leftover rows excluded from every strip and
never double-counted?

**Verdict: Functional.** `usableRows` is capped by `floor(rows * weightTotal / fieldAcres)`, and
the unassigned tail rows are never written into any strip.

## Evidence matrix

| Gate | Result |
|---|---|
| Gate | Result |
|---|---|
| Exposed | `zoneStripsForField` (`grid-tick.ts:369-375`), `headlandRows` (`registry/grid.ts:128`). |
| Reachable | as stage 2. |
| Executed | as stage 2. |
| Effective | `usableRows = min(rows, floor(rows * weightTotal / fieldAcres))`. |
| Observable | `headlandRows = grid.rows − coveredRows` (`registry/grid.ts:92-94, 128`). |
| Settled | yes. |
| Repeatable | deterministic. |

## Stage trace

- **Handler:** `zoneStripsForField` / `liveGridSummary`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** `closeNightChunks` (zone means exclude headland cells).
- **Persisted state/invariants:** strips are disjoint; tail rows belong to no zone.
- **Observation/alert:** headland row count.
- **Ledger/NAV:** headland is outside zone-acre weighting (`qDayRollup` weights zone acres only).
- **Source symbols:** `grid-tick.ts#zoneStripsForField`, `spatial-nutrients-spray-health.ts#qDayRollup`.
- **Evidence class:** source-verified.

Related design: `field-zones.ts#headlandAcres` defines the unworked remainder at zone creation.
