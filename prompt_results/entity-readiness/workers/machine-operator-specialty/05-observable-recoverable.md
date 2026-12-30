# Task assignment, review and delegation.

## Scope

Verify `TASK_KIND_SPECS` includes each mapped operation with `machine_operator` as the required specialty, that a work order binds machine plus operator through `SPECIALTY_FOR_OPERATION`, and that `operatorQualifiedForOperation` is re-checked at execution. Check `reliabilityScoreFor` affects dependability, that `ORG_OWNER_ID` governs who may delegate, and that a rejected order rolls back without consuming fuel or engine hours or minting crop work.

## Gate assessment — Observable and recoverable

| Stage | Observation / recovery surface | Evidence class | Result |
|---|---|---|---|
| 1 | `manage_workforce action=status` shows specialty + minSkill | source-verified | Pass |
| 2 | `workOrderGateView` shows `operatorQualified`, `operatorFatigue`, `machineHoursUntilService`, `machineServiceDue` | source-verified | Pass |
| 3 | Refusal codes `SPECIALTY_REQUIRED` / `INSUFFICIENT_SKILL` / `NOT_CERTIFIED` name enabling tool | source-verified | Pass |
| 4 | `get_action_capacity`, `choreHoursReserved`, `ownerHoursStatusForState` | source-verified | Pass |
| 5 | `get_task_queue`, `get_org_chart`, `verify_task` release | source-verified | Pass |
| 6 | `PAYROLL_NOW` notice; payroll penalty quote | source-verified | Pass |
| 7 | PPE status, injury notices, `WORKER_COMP_CLAIM` | source-verified | Pass |
| 8 | `get_worker_performance` publishing score and next action | source-verified | Pass |
| 9 | Condition alerts (`observe-alerts.ts`), `SERVICE_DUE` notice, `schedule_maintenance` | source-verified | Pass |
| 10 | `COLD_START_REFUSED`/`FUEL_EMPTY`/`MACHINE_LAID_UP` name `refuel`/`unlay_machine`; `manage_work_windows` read | source-verified | Pass |
| 11 | `COMBINE_SETTINGS_LOSS`, `COMBINE_UNCALIBRATED` notices; `calibrate_equipment` hint | source-verified | Pass |
| 12 | `CAPACITY_SHORTFALL` notice names `hire_contractor`; `CONTRACTOR_UNAVAILABLE` carries `nextAvailableWeek` | source-verified | Pass |
| 13 | Rejection is non-destructive; retry and recovery paths exist | source-verified | Pass |

## Trace

- Every refusal path returns a structured code plus an enabling tool
  (e.g. `repair_machine`, `schedule_maintenance`, `refuel`, `unlay_machine`,
  `manage_workforce`, `hire_contractor`).
- Recovery is reachable: repair resumes paused orders
  (`machinery-system.ts` `resumeWorkOrder`), maintenance clears `DUE_SERVICE`,
  refuel clears `FUEL_EMPTY`, `unlay_machine` clears `MACHINE_LAID_UP`.
- A no-show pauses the order with `operator_no_show` and names
  `delegate_work_order` + `resume_work_order`.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: observable and recoverable
