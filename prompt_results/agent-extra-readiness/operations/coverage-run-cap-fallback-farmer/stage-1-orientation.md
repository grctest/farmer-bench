# Stage 1 - Orientation

Does the agent see the coverage-encoding and cell-addressing contracts before creating orders?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Work-order coverage view and grid status. |
| Reachable | Yes | `workOrderCoverageView` returned by work-order tools (`work-orders.ts`, 1360-1376); `get_grid_status` (`tools/registry/grid.ts`, 138-139). |
| Executed | Yes | Any work-order status read. |
| Effective | Yes | Shows `zones`, `zoneProgress`, `doneAcres`, `doneRuns`, `committedZones`. |
| Observable | Yes | Per-order status payload. |
| Settled/durable | N/A | Read-only. |
| Repeatable | Yes | Deterministic. |

## Trace

- **Tool/schema:** `get_work_order`/status tools returning `workOrderCoverageView`.
- **Registration/availability:** scheduler domain.
- **Handler:** `work-orders.ts#workOrderCoverageView`.
- **Engine mutation:** none.
- **Source symbol:** `src/farmbench/engine/scheduler/work-orders.ts#workOrderCoverageView`.
- **Evidence class:** source-verified.

## Result

Functional. Before creating an order the agent can read the field's grid geometry (`get_grid_status`) and, after one exists, its encoded runs. What is not visible is a fallback flag on the order itself (stage 6).
