# Stage 1 — Orientation

Under a fixed seed, does the agent see each zone's acres, grid dimensions and strip row ranges
before it acts?

**Verdict: Functional.** `get_grid_status` reports per-zone strip ranges with covered-cell counts
and the headland row count, alongside grid dimensions.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `get_grid_status.liveGrid.strips.zones[*]` and `.headlandRows` (`tools/registry/grid.ts:80-129`). |
| Reachable | observe domain, phase `*`. |
| Executed | When the tool context carries the grid world (`dispatcher.ts:1446-1447`). |
| Effective | Strips are derived live via `zoneStripsForField` (`registry/grid.ts:67`). |
| Observable | `{startRow, startCol, rows, cols, coveredCells}` per strip. |
| Settled | Read-only. |
| Repeatable | Deterministic. |

## Stage trace

- **Tool/schema:** `get_grid_status`.
- **Registration/availability:** observe, order 1.7.
- **Handler:** `liveGridSummary`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** reads `entry.field.grid` and `field.zones`.
- **Observation/alert:** strip ranges, headland rows.
- **Ledger/NAV:** none.
- **Source symbols:** `tools/registry/grid.ts#liveGridSummary`, `grid-tick.ts#zoneStripsForField`.
- **Evidence class:** source-verified.
