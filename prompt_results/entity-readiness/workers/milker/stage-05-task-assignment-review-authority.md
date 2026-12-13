# Stage 5 - Task assignment and review/delegation authority

Stage verdict: **Partially functional**.

The specialty is enforced wherever parlor work binds, and a rejected binding consumes no milk,
but there is no real `TASK_KIND_SPECS`/`delegateWorkOrder` route for parlor work: the only live
milking path is the synchronous collect action.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| `assign_task` milking | Refused with `USE_MANAGE_LIVESTOCK` (task-assignments.ts:905-925). |
| `SPECIALTY_TASK_REQUIREMENTS.milking` | Present (`milking: 'milker'`, task-assignments.ts:450-465) but only reachable through `assign_task`, which refuses the kind - no live caller. |
| Work-order operation | `milking` is in `WORK_ORDER_OPERATIONS` (scheduler/work-orders.ts:70-100) and `start_work_order` accepts it, but `createOperationWorkOrder` requires a field (registry-work-orders.ts:475-480) and no completion effect exists for `milking` (no reference in crop-completion modules). |
| Rejected binding | Specialty, stall, tank and withdrawal rejections return before inventory is drawn (registry-livestock.ts:1270-1290, 1355-1440, 1610-1700). |
| Delegation | `delegate_work_order` delegates field work orders, not parlor sessions (delegation.ts:276-330). |

## Findings

- **MILK-05 (Low)** - `milking` is a registered work-order operation with no parlor semantics or
  milk effect, and `SPECIALTY_TASK_REQUIREMENTS.milking` has no live caller.
