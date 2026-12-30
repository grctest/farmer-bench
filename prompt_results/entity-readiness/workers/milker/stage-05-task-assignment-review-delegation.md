# Stage 05 — Task assignment and review/delegation authority

Prompt section 3.5.

Evidence class: **source-verified**.

## Evidence matrix

| Check | Result | Symbol | Evidence |
|---|---|---|---|
| Chore binding via `TASK_KIND_SPECS` | `TASK_KIND_SPECS.milking` exists (`baseHours 1.5`, `minSkill 0.5`) and `SPECIALTY_TASK_REQUIREMENTS.milking = 'milker'` | `engine/task-assignments.ts` | source-verified |
| `assign_task kind=milking` | **rejected before the specialty check**: `USE_MANAGE_LIVESTOCK` ("assign_task records a chore ticket only; run the parlor round with manage_livestock collect") | `engine/task-assignments.ts#planChore` | source-verified |
| `delegate_work_order` for milking | no milking work order is ever created by any public tool; `WORK_ORDER_OPERATIONS` includes `'milking'` and `SPECIALTY_FOR_OPERATION.milking = 'milker'`, so a `milking` order could in principle be delegated, but nothing creates one | `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`; `engine/delegation.ts#delegateWorkOrder` | source-verified |
| Phantom creation | `start_work_order` reads a caller `operation` and calls `createOperationWorkOrder`, which accepts any `WORK_ORDER_OPERATIONS` member (including `milking`) given a valid `fieldId`; the scheduler has no milking effect, so such an order books operator hours and settles as a field job that never touches a herd | `tools/registry/scheduler.ts` (`start_work_order`); `tools/registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Specialty mismatch blocks | `operatorQualifiedForOperation` requires the exact specialty; work-order activation returns `SPECIALTY_REQUIRED` with the required specialty + minSkill | `engine/scheduler/index.ts#operatorQualifiedForOperation`; `tools/registry-work-order-activation.ts` | source-verified |
| Rejected binding does not consume time or mint yield | refusal returns the pre-invocation state; the collect handler checks the specialty before any mutation except `milkingQueued` | `tools/livestock/registry-livestock.ts#collectLivestock`, `#queuedMilkingRejection` | source-verified |
| Review of milking results | **none**: `verifyTask` reviews `taskAssignments` tickets (or `haul` work orders); the milking result is a synchronous `collect`, so no owner/foreman review step exists for it | `engine/delegation.ts#verifyTask` | source-verified |
| Owner/foreman review of health-sensitive results | only for delegated chore/haul tickets; milking is outside it | `engine/delegation.ts#verifyTask`, `#advanceDelegationNight` | source-verified |

## Findings

- **MILK-03 (Medium):** the `milking` task-kind and specialty maps are dead
  entries for the reachable chore path, no real milking work order exists, and
  `start_work_order operation=milking` mints a phantom field order.

## Stage verdict

**Not functional for delegation/review** (source-verified); routing happens
through the synchronous `manage_livestock collect` handler instead, which has no
review step.
