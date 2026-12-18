# Stage 5 — Task assignment and review/delegation authority

**Gate:** haul work orders bind through `TASK_KIND_SPECS` and `delegateWorkOrder`; `verifyTask` routes the load/delivery under owner or foreman review where allowed; a rejected haul rolls back inventory and does not consume fuel or queue time; hauling owned by the farm is not misrouted into the CONTRACTOR channel.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Work-order binding | `delegateWorkOrder` (`src/farmbench/engine/delegation.ts:823-918`) sets `operatorId` on queued/proposed orders; `activateOperationWorkOrder` binds machine/operator | source-verified |
| TASK_KIND_SPECS live | `task-assignments.ts:54-...` defines per-kind hours/skill/critical; consumed by chore scoring and performance | source-verified |
| `verifyTask` reviews hauls | `delegation.ts:266-332` accepts a haul work-order id and stamps `haulReview` on the operator seam with manager/owner authority checks | source-verified |
| Foreman override bounded | `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9`, `autoVerify` and `taskReviewScore` (`delegation.ts:41,335-345`, `worker-performance.ts:86-106`) | source-verified |
| Hired haul not CONTRACTOR channel | contractor haul booking is `effectKind:'recorded_only'` and settles cost/standing only (`workforce.ts:1319-1342`, `coop-system.ts:977-996`); grain moves via delivery tools | source-verified |
| Rejection is non-destructive | `haul_load` returns `state: result.state` with freight unposted and booking unconsumed on activation failure (`logistics.ts:1198-1228`); gate verdicts return before an order exists (`crop-haul.ts:387-455`) | source-verified |
| Enabling tool on activation rejection | `haul_load` fallback maps codes to `manage_workforce`/`train_worker`/`activate_work_order` (`logistics.ts:1207-1215`), but the engine `SPECIALTY_REQUIRED` branch omits `enablingTool` (`registry-work-order-activation.ts:476-488`) → **LOG-06** | source-verified |

## Complete trace

- **Public tool/action + schema:** `delegate_work_order` (`workOrderId`, `workerId`, `managerId`), `verify_task` (`taskId`, `outcome`, `reviewerId`), `assign_task`, `activate_work_order`, `manage_workforce`.
- **Registration/availability:** `delegationToolEntries` orders 112–120.5 (`tools/registry/delegation.ts`), `laborToolEntries` `assign_task` at 1116.
- **Handler:** `delegateWorkOrder` checks `canSupervise`, `foremanCanAssignOrder`, spend authority, optional `isQualified`; `verifyTask` checks org authority, `autoVerify`, and writes `haulReview`/review flags.
- **Engine mutation:** `workOrders[].operatorId/status`, `workerSeams[].haulReview`, operations log row.
- **Scheduler/Night caller:** `runScheduler` rechecks qualification; `advanceDelegationNight` auto-verifies critical work within policy; `advanceWorkerPerformanceNight` folds `haulReview` into `performanceScore` (`worker-performance.ts:340-365`).
- **Persisted state & invariants:** `assertDelegationState` bounds `wastedHours`/`progressHours`; task assignment state validated in `invariants-extra.ts`.
- **Observation/alert:** `readiness.reviewBacklog`, `taskKindMinSkill`, `foremanAllowlist`, `delegationPolicies`; `delegated_review` verification outcome.
- **Ledger/NAV settlement:** freight posted only on successful activation; no inventory mutation on rejection.
- **Exact symbols:** `TASK_KIND_SPECS`, `delegateWorkOrder`, `verifyTask`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `recordVerificationOutcome`, `applyPendingHaulReviews`.
- **Evidence class:** source-verified.

## Assessment

**Pass with caveat.** Binding, review authority, rollback and contractor separation are real. **LOG-06 (Low)** remains: the engine `SPECIALTY_REQUIRED` rejection lacks an `enablingTool`, and the outer `haul_load` wrapper supplies the misleading generic `activate_work_order` rather than pointing at `manage_workforce specialty`.
