# Task assignment, review and delegation.

## Scope

Verify `TASK_KIND_SPECS` includes each mapped operation with `machine_operator` as the required specialty, that a work order binds machine plus operator through `SPECIALTY_FOR_OPERATION`, and that `operatorQualifiedForOperation` is re-checked at execution. Check `reliabilityScoreFor` affects dependability, that `ORG_OWNER_ID` governs who may delegate, and that a rejected order rolls back without consuming fuel or engine hours or minting crop work.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `task-assignments.ts#TASK_KIND_SPECS`, `SPECIALTY_TASK_REQUIREMENTS`, `assign_task`, `delegate_work_order` | source-verified | Pass |
| Reachable | `delegation.ts#delegateWorkOrder`, `assign_report`, `verify_task` | source-verified | Pass |
| Executed | scheduler re-checks `operatorQualifiedForOperation` at dispatch; `rollTaskAttendance` | source-verified | Pass |
| Effective | `reliabilityScoreFor` feeds `noShowProbFor`, `gradeTaskWork`; `ORG_OWNER_ID` governs delegation authority | source-verified | Pass |
| Observable | `get_task_queue`, `get_org_chart`, `get_worker_performance` | source-verified | Pass |
| Settled | failed critical task withholds pay through `settleWorkerPay`; rejected orders roll back without consumption | source-verified | Pass |

## Trace

- `TASK_KIND_SPECS` includes machine-operator chores (`harvest_support`,
  `ditch_mowing` require `machine_operator` via `SPECIALTY_TASK_REQUIREMENTS`).
- A work order binds machine + operator via `SPECIALTY_FOR_OPERATION`; dispatch
  re-runs `operatorQualifiedForOperation` every tick (pauses on "operator no
  longer qualified").
- `delegateWorkOrder` refuses over-limit spend with `APPROVAL_REQUIRED`; the
  owner id `ORG_OWNER_ID = 'W-owner'` is exempt from foreman/manager limits;
  foremen may only assign allowlisted operations (`foremanCanAssignOrder`).
- Rejected activation/order leaves the pre-mutation state (no fuel, engine
  hours or minted crop work on the refusal path).

## Outcome

**Functional (source-verified).** Task kinds, execution-time qualification
re-check, reliability/no-show wiring and delegation authority are live.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: functional
