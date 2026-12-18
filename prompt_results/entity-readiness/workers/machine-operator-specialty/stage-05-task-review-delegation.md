# Stage 5 — Task assignment, review and delegation

**Question:** Does `TASK_KIND_SPECS` include each mapped operation with `machine_operator` as the required specialty, does a work order bind machine+operator through `SPECIALTY_FOR_OPERATION`, is `operatorQualifiedForOperation` re-checked at execution, does `reliabilityScoreFor` affect dependability, does `ORG_OWNER_ID` govern delegation, and does a rejected order roll back without consuming fuel/hours/minting crop work?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| `TASK_KIND_SPECS` membership | `task-assignments.ts#TASK_KIND_SPECS` (54–159) lists chores (night_check, spray, harvest_support, ditch_mowing, etc.) — **no** field-operation entries (till/plant/harvest/haul/...) and `ChoreSpec` has no `requiredSpecialty` field | source-verified (MO-10) |
| Actual specialty requirement for chores | `#SPECIALTY_TASK_REQUIREMENTS` (447–459) has `machine_operator` only for `harvest_support` and `ditch_mowing` | source-verified |
| Work-order binding route | `scheduler/index.ts#SPECIALTY_FOR_OPERATION` (248) + `#operatorQualifiedForOperation` (275) at fresh bind and each tick (`~1283`, `~941`) | source-verified |
| Re-check at execution | `runScheduler` re-checks every active order before progress (`scheduler/index.ts:938–961`) | source-verified |
| Reliability / dependability | `task-assignments.ts#reliabilityScoreFor` (419) / `#noShowProbFor` (432); `rollWorkerReliabilityNight` (483); `advanceStandingDuties` uses `noShowProbFor` | source-verified |
| Delegation authority | `delegation.ts#ORG_OWNER_ID` (30), `canSupervise`, `verifyTask` (reviewer checks 294–370); `delegate_work_order` records preferred hand | source-verified |
| Rejection rollback | `registry-work-order-activation.ts` returns the original state on failed capability/header/setting/fuel verdicts (`~938`, `~948`); `runScheduler` pauses without posting fuel/wear | source-verified |
| Review consequence | `labor.ts#settleWorkerPay` withholds on `reviewState === 'failed'/'reviewed_bad'`; `verifyTask` is sole writer | source-verified |

## Complete trace

- **Public tool/action + schema:** `assign_task`, `delegate_work_order`, `verify_task`, `assign_report`, `get_task_queue`, work-order verbs.
- **Registration / availability:** `delegationToolEntries` orders 112–120.5 keyed to `ORG_OWNER_ID`; `assign_task` available after first hire.
- **Handler:** `task-assignments.ts#planChore` (864), `delegation.ts#verifyTask`/`#delegateWorkOrder`, scheduler binding.
- **Engine mutation:** lifecycle task records, `workOrders[].operatorId`, seam reliability/performance, wage withholding.
- **Scheduler/Night caller:** `advanceDelegationNight` closes overdue critical work; `runScheduler` owns progress/fuel/wear.
- **Persisted state/invariants:** `taskAssignments`, `workerSeams`, `workOrders`; `assertDelegationState`, `assertStandingDutiesState`.
- **Observation/alert:** `get_task_queue`, `get_delegation_status`, `reviewBacklog`, `FOREMAN_NOT_AUTHORISED`.
- **Ledger/NAV:** no cost on a rejected order; failed critical review withholds accrued pay and emits `CRITICAL_TASK_REVIEW_FAILED`.
- **Exact source symbols:** `TASK_KIND_SPECS`, `SPECIALTY_TASK_REQUIREMENTS`, `SPECIALTY_FOR_OPERATION`, `operatorQualifiedForOperation`, `reliabilityScoreFor`, `ORG_OWNER_ID`, `verifyTask`, `planChore`.

## Assessment

**Partial.** The functional field-operation binding is correct and re-checked, delegation authority and review consequences are live, and rejections are non-destructive. The prompt's specific claim about `TASK_KIND_SPECS` is false for machine operations: they live in the work-order map, not the chore spec (MO-10).
