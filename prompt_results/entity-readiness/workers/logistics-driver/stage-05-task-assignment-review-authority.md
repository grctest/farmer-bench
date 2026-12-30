# Stage 5 — Task assignment and review/delegation authority

## Scope

Haul work orders bind through `TASK_KIND_SPECS` and `delegateWorkOrder`;
`verifyTask` routes the load/delivery under owner or foreman review; a rejected
haul rolls back inventory and consumes no fuel or queue time; hauling owned by
the farm is not misrouted into CONTRACTOR.

## Trace

- **TASK_KIND_SPECS is chore-only.** `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS`
  covers `night_check`, `lambing_watch`, `spray`, `harvest_support`, etc. — there
  is **no haul task kind**. A haul is a `WorkOrderState.operation = 'haul'` bound
  via `delegate_work_order` / `activate_work_order`, not a task-assignment ticket.
- `src/farmbench/engine/delegation.ts#delegateWorkOrder` requires a
  queued/proposed order, an employed rested worker, manager authority, spend
  authority and `operatorQualifiedForOperation`.
- `src/farmbench/engine/delegation.ts#verifyTask` branches on a haul work order:
  writes `workerSeams[].haulReview`, enforces manager-of-operator authority and
  `autoVerify`; reviewer is the owner or a foreman.
- `worker-performance.ts#applyPendingHaulReviews` folds the review into
  `performanceScore` once per order (`lastScoredHaulId`).
- Rejected activation returns the pre-call state before freight is posted; the
  booking stays unconsumed (`haul_load`).
- CONTRACTOR hauling is a separate path (`registry/machinery/hire-contractor.ts`,
  `operatorId: 'CONTRACTOR'`); `haul_load` never sets it.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Haul binds through a work order | `WorkOrderState.operation='haul'` | source-verified | Pass |
| `TASK_KIND_SPECS` contains haul | absent — chore-only table | source-verified | **Prompt premise mismatch** |
| `delegateWorkOrder` gates | `delegation.ts` | source-verified | Pass |
| `verifyTask` haul review | `delegation.ts` | source-verified | Pass for `haul`; **gap for `transport_machine` — LOG-09** |
| Rejected haul rolls back | activation returns pre-state, no freight | source-verified | Pass |
| Not misrouted to CONTRACTOR | distinct path | source-verified | Pass |

**Stage verdict: Fully functional for `haul` work order; one Low gap (LOG-09).**
