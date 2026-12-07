# Stage 1: Orientation

Under seed 42, does the agent see whether a grid exists, its cell size and its ruleset gating before relying on cell data?

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | `get_grid_status` exposes `cellM`, chunks, LOD ladder (`grid.ts:97-130`); zone detail exposes grid geometry (`observability.ts:1317-1325`). |
| Reachable | Yes | Observe domain, phase `'*'`. |
| Executed | source-verified | Read-only handlers. |
| Effective | Partial | Cell size is visible; no gating field is reported because the only ruleset is `realism_v1`. |
| Observable/recoverable | Partial | LOD downgrade via `lod.warning`; cap fallback not shown. |
| Settled/durable | n/a | Read-only. |
| Repeatable/economical | Yes | Paged. |

## Per-stage trace

- Tool/schema: `get_grid_status`, `get_zone_detail`.
- Registration/availability: `gridToolEntries` (`tools/registry/grid.ts:134`).
- Handler: `liveGridSummary` (`grid.ts:48-131`).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `field.gridRef` (`state/field-state.ts:162`).
- Observation/alert: `cellM`, `strips`, `lod`.
- Ledger/NAV: none.
- Source symbol: `tools/registry/grid.ts#liveGridSummary`.
- Evidence class: source-verified.

The agent can confirm a 1 m grid exists. It cannot see the work-order coverage cell size or whether the mask path or the permille fallback is in force.
