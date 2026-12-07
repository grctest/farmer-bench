# Stage 2 - Order creation

Does a coverage work order initialize a bounded cell grid?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `start_work_order` / zone tools. |
| Reachable | Yes | Scheduler domain, `M/A/E`. |
| Executed | Yes | `createWorkOrder` (`work-orders.ts`, ~600-625). |
| Effective | Yes | `cellM` defaults to 10 and is stored on `coverage` (619). |
| Observable | Yes | `workOrderCoverageView` after creation. |
| Settled/durable | Yes | Coverage persisted on the order. |
| Repeatable | Yes | Deterministic geometry. |

## Trace

- **Tool/schema:** zone/coverage creation (`src/farmbench/tools/registry-work-order-zones.ts`), `cellM` typed `1 | 5 | 10` (227, 258); engine `createWorkOrder` accepts `input.cellM ?? 10` (`work-orders.ts`, 619).
- **Handler:** `createWorkOrder`.
- **Engine mutation:** adds a bounded `CoverageRun` grid to the order.
- **Scheduler/Night caller:** later advanced by `runScheduler`.
- **Persisted state/invariants:** `WorkOrderCoverage` with `cellM`, `doneRuns`, `doneAcres`.
- **Observation/alert:** coverage view.
- **Source symbol:** `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`.
- **Evidence class:** source-verified.

## Result

Functional. The public zone tool restricts `cellM` to 1/5/10, and the grid is bounded at rasterization time by `WORK_ORDER_MASK_CELL_CAP`.
