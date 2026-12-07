# Stage 1: Orientation

Does the agent see coverage masks, zone acreage and setback geometry before requesting a half-field pass?

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | Zone detail exposes acres, grid geometry and cells (`observability.ts:1274-1328`); work orders expose a coverage view (`registry/scheduler.ts:1138`). |
| Reachable | Yes | Observe tools are phase `'*'`. |
| Executed | source-verified | Handlers read state only. |
| Effective | Partial | Setback geometry is not exposed; there is no per-zone buffer distance in the zone detail payload. |
| Observable/recoverable | Partial | `get_grid_status` shows active orders and dirty zones (`grid.ts:196-230`). |
| Settled/durable | n/a | Read-only. |
| Repeatable/economical | Yes | Paged. |

## Per-stage trace

- Tool/schema: `get_zone_detail`, `get_work_orders`, `get_grid_status`.
- Registration/availability: `observe` domain, phase `'*'`.
- Handler: `observability.ts:1240-1330`, `grid.ts:145-254`.
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: `field.zones`, `field.zoneSoils`, `order.coverage`.
- Observation/alert: coverage view via `workOrderCoverageView` (`registry/scheduler.ts:1138`).
- Ledger/NAV: none.
- Source symbol: `tools/registry/observability.ts#observabilityToolEntries`.
- Evidence class: source-verified.

The agent can see zone acreage and the worked coverage of an order, but cannot see buffer/setback distances in the same place, so it cannot plan a setback-respecting half-field pass from observation alone.
