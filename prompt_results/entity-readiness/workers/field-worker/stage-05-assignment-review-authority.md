# Stage 5 — Task assignment and review/delegation authority

**Verdict: Fully functional** [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| Field work orders bind through `TASK_KIND_SPECS` and `delegateWorkOrder` | Chores bind via `planChore`/`TASK_KIND_SPECS`; work orders bind via `delegateWorkOrder`, which requires a queued/proposed order, employed worker, rested/uninjured, manager authority, spend authority and optional `isQualified` predicate | `task-assignments.ts#TASK_KIND_SPECS:54–164`; `delegation.ts#delegateWorkOrder:823–884` | source-verified |
| `verifyTask` routes field work under owner or foreman review | Owner review unconditional; foreman review requires an autonomy policy (`reviewThreshold`/`autoVerify`) and manager identity; failed critical tickets can only be reopened by owner or a ≥0.9 foreman override | `delegation.ts#verifyTask:266–394`, `#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE:41` | source-verified |
| `FOREMAN_TASK_ALLOWLIST` interaction | Fence/water/ditch/mowing/filing-style chores are foreman-delegable; `scouting_transect`, `harvest_support`, `spray` are not; work-order `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` | `delegation.ts#FOREMAN_TASK_ALLOWLIST:659–675`, `#FOREMAN_BLOCKED_OPERATIONS:678–688` | source-verified |
| Rejected binding rolls back without hours or phantom completion | All refusal branches return `{state, code}` unchanged; qualification/spend checks occur before the `workOrders` copy is written | `delegation.ts:834–874`; `task-assignments.ts#planChore` refusals | source-verified |
| Delegated spend bounded | `MAX_SPEND_AUTHORITY_CENTS` caps `setSpendLimit`; `withinSpendAuthority` checked for both manager and worker | `workforce.ts:68,881–904,977–988`; `delegation.ts:862–868` | source-verified |

## Complete trace

- **Public tool / schema:** `delegate_work_order`, `verify_task`, `assign_report`, `promote_worker`, `set_autonomy_policy`, `assign_task`/`assign_task` review actions; schemas carry `workOrderId`/`taskId`, `workerId`, `managerId`, `outcome`, `reviewThreshold`, `autoVerify`, `spendLimitCents`.
- **Registration / availability:** `delegationToolEntries` hidden until first hire; `laborPerformanceToolEntries` for autonomy.
- **Handler / execution:** `delegateWorkOrder` mutates only on success (sets `operatorId`, `status: queued`); `verifyTask` stamps `reviewState`, `status: verified`, ops-log entry, and can reopen failed critical work; `reinstructTask`/`refuseTask`/`reportTaskBlocker` provide recovery messages.
- **Engine mutation:** `workOrders[].operatorId`, `taskAssignments[].status/reviewState/reviewSource`, `workerSeams.spendLimitCents`, `instructionAudits`.
- **Scheduler / Night caller:** `advanceDelegationNight` closes overdue critical tasks before payroll at Night (`labor-system.ts:645–666`); `runNightDomainPasses` runs it once.
- **Persisted state / invariants:** task/work-order/seam state; `assertWithholdingReconciled` ties withheld pay to unreviewed failed tasks.
- **Observation / alert:** `CrewReadinessObservation.managerId`, `reviewThreshold`, `autoVerify`, `taskReviewScore`, `spendLimitCents`, `directReports`, `spanUsed/spanLimit`; paused orders name `delegate_work_order`/`resume_work_order`.
- **Ledger / NAV:** delegating bookings price cost against authority but post no money until work settles; failed review can escrow wages (`settleWorkerPay`).
- **Evidence class:** source-verified.

## Notes / findings

None in this stage. FW-01 is a `soil_test` worker-binding refusal, not a work-order binding.
