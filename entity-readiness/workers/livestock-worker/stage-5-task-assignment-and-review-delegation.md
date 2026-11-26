# Stage 5 — Task assignment and review/delegation authority

**Stage verdict: Partially functional.** `assign_task` and `delegate_work_order` bind real work and `verifyTask` is a real review gate, but standing care duties never enter the task-review lifecycle, so health-sensitive duties are unreviewable and cannot have their pay withheld.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `TASK_KIND_SPECS` publishes chore specs (night_check, lambing_watch, feeding_assist, etc.) | `task-assignments.ts:40-127` | source-verified |
| `planChore` validates skill, supervision, wording and attendance; rejects without mutation | `task-assignments.ts:673-847`; handler `labor.ts:821-856` | source-verified |
| `delegateWorkOrder` binds queued/proposed orders to a qualified hand with authority check | `delegation.ts:442-512`; registry `tools/registry/delegation.ts` | source-verified |
| `verifyTask` records manager review on a lifecycle task, rejects terminal tasks | `delegation.ts:190-234`; tool `delegation.ts:56-85` | source-verified |
| `FOREMAN_TASK_ALLOWLIST` allows `feeding_assist`, excludes vaccinate/vet (not task kinds) | `delegation.ts:285-301`; handler `labor.ts:801-807` | source-verified |
| Night closes critical unreviewed tasks to `failed` and withholds pay | `delegation.ts:236-283`; `labor.ts:861-885`; `labor-system.ts:674-695` | source-verified |
| Standing duties create no `taskAssignments` rows → no review/pay-hold path for them | `workforce.ts:302-418` vs `task-assignments.ts:604-625` | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `assign_task` (`kind`, `workerId`, `hours`, `instructionText`, `targetId`, `stopRule`, `escalationContact`, `managerId`) at `labor.ts:725-764,765-853`; `delegate_work_order` (`workOrderId`, `workerId`, `managerId`) and `verify_task` (`taskId`, `outcome`, `reviewerId`) at `tools/registry/delegation.ts`. Closed fallback schemas contain all these keys.
2. **Registration / availability predicate.** `assign_task` requires an employed worker (`labor.ts:732-734`); delegation write tools require employed worker (`delegation.ts:33-34,63-64`); `get_task_queue`/`get_org_chart` are `phase '*'` read tools.
3. **Handler.** `assign_task` verifies worker employed/fatigue/injury, manager authority, calls `planChore`, appends an instruction audit and task ticket, applies worker fatigue/pay/morale, and appends owner `night_work` exposure for night chores (`labor.ts:765-1019`). `delegateWorkOrder` requires manager, queued/proposed order, rested worker, spend authority and optional qualifier (`delegation.ts:454-487`).
4. **Engine mutation.** `appendTaskAssignment`/`appendInstructionAudit` (`task-assignments.ts:604-640`); work order `operatorId` set and proposed→queued (`delegation.ts:488-511`); `verifyTask` sets `status: verified`, `reviewState: reviewed_ok|reviewed_bad` (`delegation.ts:221-233`).
5. **Scheduler / Night caller.** `advanceDelegationNight` closes overdue critical work (`delegation.ts:245-282`); `advanceWorkerPerformanceNight` scores it (`worker-performance.ts:231-293`); `settleWorkerPay` withholds using `failedReviewWithholdingCents` (`labor.ts:125-188`, `labor-system.ts:861-885`).
6. **Persisted state + invariants.** `taskAssignments`, `instructionAudits`, `workerSeams`, `workOrders`; bounded and validated (`invariants-extra.ts`, `invariants.ts:11`); `progressHours`/`wastedHours` bounded by `requiredHours`.
7. **Observation / alert.** `get_task_queue`, `get_delegation_status`, `get_worker_performance` expose status/review/withholding (`delegation.ts:103-127`, `labor-performance.ts:109-145`); `CRITICAL_TASK_REVIEW_FAILED` notice names `verify_task` in message text (`labor.ts:156-165,870-884`) but has no `NOTICE_TOOL_BY_CODE` entry (`observe-alerts.ts:1495-1547`).
8. **Ledger / NAV settlement.** Chore pay accrues to `payAccruedCents` then `wagesPayableCents` (`labor.ts:960-978`, `labor-system.ts:858-869`); withheld pay stays in `worker.withheldPayCents` and is not paid (`labor.ts:145-166`).
9. **Gate result.** Exposed ✓, Reachable ✓, Executed ✓, Effective ✓ for `assign_task` chores / **partial** for standing duties, Observable ✓ for task queue, Settled ✓, Repeatable ✓.

## Findings attached to this stage

- **LW-02 (High)** — health-sensitive standing duties bypass the review/pay-hold lifecycle entirely.
- **LW-08 (Medium)** — review-failed notice lacks structured enabling tool.

Fix and regressions: `findings-and-fixes.md`.
