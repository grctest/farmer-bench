# Stage 5 — Task assignment and review/delegation authority

**Verdict:** Partially functional. Chore assignment, specialty-adjusted grading and owner/foreman review are wired; work-order delegation cannot bind stock work, missing specialty is not a hard block, and a failed critical review cannot be re-reviewed.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `assign_task`, `delegate_work_order`, `verify_task`, `get_task_queue` registered once | `registry/labor.ts:728`; `registry/delegation.ts` | source-verified |
| Reachable | Pass | Delegation tools appear after first hire; foreman allowlist restricts chores and orders | `registry/labor.ts:732-734`; `delegation.ts:286-301,303-304` | source-verified |
| Executed | Pass | `verifyTask` records manager review with `reviewSource='manager'`; `delegateWorkOrder` binds qualified hand to a work order | `delegation.ts:191-234,443-511` | source-verified |
| Effective | Fail | No work-order operation is a stock operation, so `delegateWorkOrder` cannot bind stock work; missing specialty only changes quality | `scheduler/index.ts:209-228`; `work-orders.ts:16-39`; `task-assignments.ts:419-428` (SP-01, SP-02, SP-12) | source-verified |
| Observable + recoverable | Fail | Withheld-pay notices advertise `verify_task`, but `verifyTask` rejects `status='failed'` | `labor.ts:156-165`; `delegation.ts:203-210`; `labor-performance.ts:141` (SP-03) | source-verified |
| Settled + durable | Pass | Failed critical pay withheld via `failedReviewWithholdingCents` and posted at Night; task status persisted | `labor.ts:169-188`; `labor-system.ts:861-885` | source-verified |
| Repeatable + economical | Partial | A rejected binding does not fabricate health outcomes or consume supplies (no mutation before gates); economics not probed | `delegation.ts:454-487`; `registry/labor.ts:769-807` | source-verified |

## Full trace

**Public tool / action + exact schema.** `assign_task` args include `kind`, `workerId`, `hours`, `instructionText`, `stopRule`, `escalationContact`, `managerId`, `targetId` (`registry/labor.ts:728-736`). `delegate_work_order` args `workOrderId|work_order_id`, `workerId`, `managerId` (`input-schema-fallbacks.json`). `verify_task` args `taskId|task_id`, `outcome`, `reviewerId`.

**Registration / availability predicate.** `delegationToolEntries` spread at `registry.ts:174`; `assign_task` requires employed hands (`registry/labor.ts:732-734`); foreman restrictions via `canSupervise`, `foremanCanAssign`, `foremanCanAssignOrder` (`registry/labor.ts:798-807`; `delegation.ts:475`).

**Handler.** `assign_task` as stages 2/4. `delegate_work_order` (`delegation.ts:443`) checks supervisor, queued/proposed status, employed worker, exhaustion, foreman order allowlist, spend authority (`APPROVAL_REQUIRED` at `:480`), and optional `isQualified` (`OPERATOR_NOT_QUALIFIED` at `:486`); registry passes `operatorQualifiedForOperation`. `verify_task` (`delegation.ts:191`) rejects terminal status (`TASK_NOT_REVIEWABLE`), requires supervisor and task manager match, then writes `reviewState`.

**Engine mutation.** `assign_task` writes `TaskAssignmentState` with `workQuality`, `progressHours`, `requiredHours`, `hours`, `targetId`, `stopRule` (`registry/labor.ts:886-944`). `verifyTask` writes `status='verified'`, `reviewSource='manager'`, `reviewState` (`delegation.ts:221-233`). `delegateWorkOrder` sets `operatorId` and emits `WORK_ORDER_DELEGATED` notice (`:488-510`).

**Scheduler/Night caller.** `advanceDelegationNight` (`delegation.ts:237`) closes overdue tasks; critical unreviewed work fails closed unless a foreman with `autoVerify` and sufficient `taskReviewScore` self-verifies (`:258-280`). Called from `labor-system.ts:591,678`; worker-performance night pass at `:593`.

**Persisted state + invariants.** `TaskAssignmentState` with `reviewSource` seam (`worker-performance.ts:18-22`); `assertDelegationState` (`invariants-extra.ts:483`) checks hierarchy/task lifecycle, `progressHours <= requiredHours`, non-negative `wastedHours`.

**Observation / alert.** `crew:review_backlog` alert (`observe-views.ts:2114-2125`); `get_task_queue`, `get_delegation_status`; `get_worker_performance` returns `failedReviewTaskIds` and `reviewWithheldCents` with `enablingTool: 'verify_task'` (`labor-performance.ts:123-142`).

**Ledger / NAV settlement.** `settleWorkerPay` (`labor.ts:125`) withholds `failedCriticalPayCents` from accrued pay, emits `CRITICAL_TASK_REVIEW_FAILED` notice at Night (`labor-system.ts:870-884`). No cash minted on rejection paths.

**Exact source symbols.** `delegation.ts#verifyTask:191`, `#advanceDelegationNight:237`, `#delegateWorkOrder:443`, `#FOREMAN_TASK_ALLOWLIST:286`; `scheduler/index.ts#operatorQualifiedForOperation:239`, `#SPECIALTY_FOR_OPERATION:209`; `task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS:404`, `#specialtySkillFactor:419`, `#gradeTaskWork:522`; `labor.ts#settleWorkerPay:125`, `#failedReviewWithholdingCents:169`; `registry/labor.ts:798-853`.

**Evidence class.** **source-verified**. No dispatcher probe was run; the failed-review recovery contradiction is a source-level control-flow finding, not a runtime observation.

## Findings

`SP-01`, `SP-02`, `SP-03`, `SP-12`. See [findings-and-fixes.md](findings-and-fixes.md).
