# Stage 5 — Task assignment and review/delegation authority

**Stage verdict: Fully functional.** Work-order bindings require qualification; delegation injects the same qualification predicate, enforces foreman restrictions and spend authority, and a rejected binding leaves state untouched.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| Work orders bind only a qualified operator | `src/farmbench/tools/registry-work-order-activation.ts:100-310`; `scheduler/index.ts#operatorQualifiedForOperation:239-307` | source-verified | Executed pass |
| `delegateWorkOrder` injects `operatorQualifiedForOperation` | `src/farmbench/engine/delegation.ts#delegateWorkOrder:443-512`; `tools/registry/delegation.ts:255-268` | source-verified | Executed pass |
| Foreman cannot review/delegate spray or harvest | `delegation.ts#FOREMAN_BLOCKED_OPERATIONS:304`, `#foremanCanAssignOrder:307-309`, `#canSupervise:51` | source-verified | Effective pass |
| `verifyTask` routes operator work under owner/foreman review | `delegation.ts#verifyTask:191-234` | source-verified | Effective pass |
| Terminal tasks cannot be re-reviewed | `delegation.ts:203-210` | source-verified | Recoverability pass |
| Failed review withholds pay and offers `verify_task` | `labor.ts#settleWorkerPay:125-167`; `labor-system.ts:861-884` | source-verified | Settled pass |
| Rejected binding does not consume hours | `registry-work-order-activation.ts:100-106,146-149,216-310` (all failures return original `state`) | source-verified | Recoverable pass |

## Full end-to-end trace

**Public tool / action + exact schema.** `assign_task` (`labor.ts`, workerId/kind/duration/instructionText/targetId/stopRule/managerId), `delegate_work_order` (`workOrderId`/`work_order_id`, `workerId`/`worker_id`, `managerId`/`manager_id`), `verify_task` (`taskId`/`task_id`, `outcome`, `reviewerId`), `assign_report`, `get_task_queue`, `get_org_chart`, `get_delegation_status`. Schemas generated from per-tool fallback keys (`input-schema-fallbacks.json`).

**Registration / availability predicate.** `delegationToolEntries` and labor entries spread once (`registry.ts:170-174`); `delegate_work_order.available` requires an employed worker (`tools/registry/delegation.ts:250-252`); `verify_task` requires an employed supervisor through `canSupervise` in the engine.

**Handler.** `delegate_work_order.invoke` calls `delegateWorkOrder` with the injected state-derived predicate (`delegation.ts:261-268`); `verify_task.invoke` calls `delegation.ts#verifyTask` (registry/delegation.ts earlier entries); `assign_task.invoke` calls `planChore` with `workerSkillFactor`, attendance roll and manager resolution (`tools/registry/labor.ts:765-853`).

**Engine mutation.** `delegateWorkOrder` writes `operatorId` and promotes `proposed → queued`, emits `WORK_ORDER_DELEGATED` with a unique notice (`delegation.ts:488-511`). `verifyTask` sets `status: verified`, `reviewSource: manager`, `reviewState: reviewed_ok|reviewed_bad` (`delegation.ts:221-233`). `assign_task` appends a `TaskAssignmentState` plus an instruction audit and consumption of `hours` through `planChore`.

**Scheduler / Night caller.** Night calls `advanceDelegationNight` (`labor-system.ts:590-591,676-695`) which fails closed critical unreviewed work (`delegation.ts:237-283`) and preserves standing-duty results (`workforce.ts:302-330`). Scheduler owns dispatch/progress/fuel/wear after delegation (`registry/delegation.ts:254` description).

**Persisted state + invariants.** `taskAssignments`, `delegation.records`, `workerSeams.managerId/spendLimit`, `workOrders[].operatorId`; `assertDelegationState` / `assertOrgHierarchy` validate supervisor graph and task bounds (`invariants-extra.ts`, `delegation.ts#assertOrgHierarchy:130`).

**Observation / alert.** `get_task_queue`, `get_delegation_status` derive supervisors from `delegationView` (`delegation.ts:115`); `buildObservation.readiness.crew[].managerId` and `reviewBacklog.criticalUnreviewed` surface outstanding reviews (`observe-views.ts:1911-1916,1925`).

**Ledger / NAV settlement.** Delegation itself posts no cash; `failedReviewWithholdingCents` prices withheld hours at the worker wage (`labor.ts:169-188`) and `settleWorkerPay` escrows them with a `CRITICAL_TASK_REVIEW_FAILED` notice (`labor-system.ts:861-884`). No money is minted on a rejected binding.

**Exact source symbols.** `delegation.ts#delegateWorkOrder:443`, `#verifyTask:191`, `#advanceDelegationNight:237`, `#FOREMAN_BLOCKED_OPERATIONS:304`, `#canSupervise:51`; `tools/registry/delegation.ts#delegate_work_order:246`; `registry-work-order-activation.ts#activateWorkOrder`; `task-assignments.ts#planChore:673`.

**Evidence class:** source-verified; no runtime probe.

## Findings raised

None new. See `findings-and-fixes.md`.
