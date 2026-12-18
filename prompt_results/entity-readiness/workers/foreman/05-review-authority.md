# Stage 5 — Task assignment and review/delegation authority

**Gates assessed:** Exposed, Reachable, Executed, Effective, Observable/recoverable. **Result: Partial** (F-C1, F-H1, F-H2, F-H3, F-M1). Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| `delegate_work_order` routes work under a manager | `engine/delegation.ts#delegateWorkOrder` :823-916; `tools/registry/delegation.ts` entry :276-325 | source-verified |
| `verify_task` lets a foreman review delegated work | `engine/delegation.ts#verifyTask` :266-465; tool entry :69-115 | source-verified |
| `set_autonomy_policy` sets threshold 0..1 + autoVerify | `engine/worker-performance.ts#setAutonomyPolicy` :198-240 (range check :220-226, seam write :227-231) | source-verified |
| Owner supervision never assignable | `assignReport` :237-238 `INVALID_REPORT`; `setAutonomyPolicy` requires employed foreman :208-214; `orgChart` :108-127 always roots at `ORG_OWNER_ID` | source-verified |
| No policy → `FOREMAN_NOT_AUTHORISED` | `verifyTask` :370-379; registered `tools/tool-codes.ts:504` | source-verified |
| Critical work fails closed unreviewed | `advanceDelegationNight` :600-618 (`failed` when critical & no review & no autoVerify); `nightAutoVerify` :474-492 | source-verified |
| autoVerify passes only at/above configured floor | `nightAutoVerify` :491 compares `taskReviewScore >= reviewThreshold`; manual path `verifyTask` :382-385 also requires `autoVerify===true` | source-verified |
| Manual override floor is 0.9 and friction-heavy | `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` :41, applied at :335-345; `taskReviewScore` defaults 0.85/0.5 (`worker-performance.ts:27-29,86-106`) | source-verified (F-M1) |
| Blocked operation rejects with a code + retry | `delegateWorkOrder` :859-861 `FOREMAN_NOT_AUTHORISED`; no enabling tool in the mapper :305-322 | source-verified (F-H3) |
| Exported schema admits every handler arg | `set_autonomy_policy` drops `autoVerify`, `verify_task` drops `outcome`/`reviewerId`, `delegate_work_order` drops `managerId` via `registry.ts#mutationToolArgKeys` :392-413 | source-verified (F-C1/F-H1/F-H2) |

## Complete trace

- **Public tool/action + schema:** `delegate_work_order` (`workOrderId`, `workerId`, `managerId`), `verify_task` (`taskId`, `outcome`, `reviewerId`), `set_autonomy_policy` (`workerId`, `reviewThreshold`, `autoVerify`), `assign_report`. Generated schemas are filtered — see findings.
- **Registration/availability:** `delegationToolEntries` (orders 112-120.5) and `laborPerformanceToolEntries` (49.51-49.54) each appear once; write tools gated on an employed worker, `get_delegation_status` read-only `'*'`.
- **Handler:** `verifyTask` resolves reviewer from explicit id, task manager, or owner; `setAutonomyPolicy` grants the seam; `delegateWorkOrder` enforces blocklist, spend authority and qualification.
- **Engine mutation:** `taskAssignments[].status/reviewState/reviewSource/ownerAudited`; `workerSeams[].reviewThreshold/autoVerify/managerId/spendLimitCents`; `workOrders[].operatorId`.
- **Scheduler/Night caller:** `advanceDelegationNight` from `createLaborSystem` Night branch (`labor-system.ts:647-650`, once — `runNightDomainPasses` receives `delegationAdvanced=true` at :1174); scheduler owns progress/fuel/wear and emits `WORK_ORDER_REASSIGNED` (:1404-1415).
- **Persisted state/invariants:** `assertWithholdingReconciled` (`labor.ts:449-474`) after `verifyTask`; `assertOrgHierarchy` in invariants.
- **Observation/alert:** `delegationPolicyObservations` projected into observations (`observe.ts:4635-4637`); `reviewBacklog` (:4642-4649); `crew:review_backlog` alert with `enablingTool:'get_task_queue'` (`observe-views.ts:4986-4997`); rejection hints `set_autonomy_policy` (`delegation tool :106-111`).
- **Ledger/NAV:** no cash mint in review; `verifyTask` releases bounded escrow (`delegation.ts:406-412`); `settleWorkerPay` withholds on `reviewed_bad`/`failed` (`labor.ts:399-441`).
- **Exact source symbols:** `verifyTask`, `delegateWorkOrder`, `setAutonomyPolicy`, `nightAutoVerify`, `taskReviewScore`, `advanceDelegationNight`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `FOREMAN_BLOCKED_OPERATIONS`.
- **Evidence class:** source-verified.

## Assessment

The authority engine is real, fails closed and is recoverable, but the **provider surface blocks the grant**: without `autoVerify` in the exported schema, a schema-driven agent cannot grant review power; without `outcome`, it cannot record a bad review; without `managerId`, it cannot delegate under a foreman. The manual 0.9 override is a friction, not a dead Night path. Five findings attach here; see `findings-and-fixes.md`.
