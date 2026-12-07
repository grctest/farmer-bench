# Stage 1: Orientation

Does the agent see grid weather state and any LOD downgrade notice before acting?

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | `get_grid_status` exposes LOD warning/degraded and zone moisture (`grid.ts:97-130`). |
| Reachable | Yes | Observe domain, phase `'*'`. |
| Executed | source-verified | Read-only handler. |
| Effective | Partial | No per-cell weather delta, hail swath or drift exposure is exposed. |
| Observable/recoverable | Partial | `GRID_LOD_DOWNGRADE` notice (`grid-tick.ts:1099-1114`) is in `state.notices`, readable via `get_notices`. |
| Settled/durable | n/a | Read-only. |
| Repeatable/economical | Yes | Paged. |

## Per-stage trace

- Tool/schema: `get_grid_status`, `get_notices`.
- Registration/availability: `gridToolEntries` order 1.7 (`grid.ts:134`).
- Handler: `liveGridSummary` (`grid.ts:48-131`).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `state.notices`, `state.gridQuality`, grid store.
- Observation/alert: `lod.degraded`, `lod.warning`, `qDayByZone`.
- Ledger/NAV: none.
- Source symbol: `tools/registry/grid.ts#liveGridSummary`.
- Evidence class: source-verified.

The agent can learn about a LOD downgrade but cannot see the weather deltas themselves, so it cannot reason about which cells got more rain or hail before acting.
