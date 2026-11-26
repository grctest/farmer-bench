# Stage 5 — Task assignment, review and delegation

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `assign_task` `src/farmbench/tools/registry/labor.ts:726-737`; `delegate_work_order` `src/farmbench/tools/registry/delegation.ts` (schema keys `[action, managerId, manager_id, workerId, worker_id, workOrderId, work_order_id]`); `verify_task`, `get_task_queue`, `get_org_chart` (`lat.md/tool-catalog.md:35`) | Tools exposed; `spray_guard` is a valid chore kind | source-verified |
| Registration / availability predicate | `assign_task.available` requires an employed hand (`labor.ts:732-734`); delegation tools appear after a hire (`lat.md/scheduler.md:53-55`) | No hidden state beyond employment | source-verified |
| Handler | `assign_task` invoke `labor.ts:737+` → `planChore`; `delegateWorkOrder` `src/farmbench/engine/delegation.ts:443-511`; `verifyTask` `:199-234` | Real handlers; chore and work-order paths are separate | source-verified |
| Engine mutation | `TASK_KIND_SPECS` `src/farmbench/engine/task-assignments.ts:40-127` — has `spray_guard` (`:91-96`, minSkill 0.5, critical) but **no `spray` task kind and no certification field** (SH-12); `SPECIALTY_TASK_REQUIREMENTS.spray_guard='spray_hand'` `:403-413`; `rollTaskAttendance` `:479-516`; `planChore` `:673-847` | Task assignment exists for guard duty; spray work orders bind via `SPECIALTY_FOR_OPERATION`/cert gates, not `TASK_KIND_SPECS` | source-verified |
| Scheduler / Night caller | `operatorQualifiedForOperation` `src/farmbench/engine/scheduler/index.ts:239-307` rechecked at activation (`src/farmbench/tools/registry-work-order-activation.ts:216-252`) and dispatch (`scheduler/index.ts:759-778`); `advanceDelegationNight` `delegation.ts:237-283` fails critical unreviewed work closed | Qualification rechecked at execution; review rolls at Night | source-verified |
| Persisted state + invariants | `TaskAssignmentState` on `taskAssignments`; `assertDelegationState` (`lat.md/invariants.md:17`); terminal statuses cannot be re-reviewed (`delegation.ts:203-210`) | Review/rejection lifecycle persists | source-verified |
| Observation / alert | `delegationView` `delegation.ts:114-123`; `readiness.reviewBacklog` `observe.ts:1519-1523`; `get_task_queue`, `get_delegation_status` | Agent sees supervisors/tasks/review backlog | source-verified |
| Ledger / NAV settlement | `settleWorkerPay` withholds pay on failed critical work `src/farmbench/engine/labor.ts:125-167`; `pay_payroll` `src/farmbench/tools/registry/labor-payroll.ts:18-158`; review holds named in notices `labor-system.ts:870-884` | Failed review withholds cash; no quality minted for failed work | source-verified |

## Full trace

- **Public tool/action + schema.** `assign_task(kind='spray_guard', workerId, instructionText, targetId, stopRule)`; `delegate_work_order(workOrderId, workerId, managerId)`; `verify_task(taskId, outcome)`.
- **Registration/availability.** `assign_task` requires employment; delegation tools gated on an employed worker; no placeholder duplicates.
- **Handler.** `planChore` validates skill/instruction/stop rule, rolls attendance via `noShowProbFor`, computes quality via `gradeTaskWork` with `specialtySkillFactor`; `delegateWorkOrder` checks supervisor authority, order status, fatigue/injury, spend authority and an **optional** `isQualified` callback (`delegation.ts:448-487`) — SH-14.
- **Engine mutation.** Chores mutate hours/fatigue/pay/quality; work orders mutate `operatorId` and status. Spray orders do **not** use `TASK_KIND_SPECS`; they are gated by `operatorQualifiedForOperation` and activation cert checks.
- **Scheduler/Night.** Night `advanceDelegationNight` closes overdue critical tasks; an unreviewed critical task fails closed unless a foreman's `autoVerify` threshold is met (`:258-280`). Foremen are blocked from delegating `spray`/`harvest` orders (`FOREMAN_BLOCKED_OPERATIONS` `:303-309`); `ORG_OWNER_ID='W-owner'` `:29` governs authority.
- **Persisted state/invariants.** Task lifecycle statuses are terminal; delegation state validated.
- **Observation/alert.** `readiness.reviewBacklog`, `get_task_queue`, `get_delegation_status`.
- **Ledger/NAV/settlement.** `noShowProbFor`/`reliabilityScoreFor` drive attendance (`task-assignments.ts:381-401`); `settleWorkerPay` withholds failed critical pay with a `verify_task` enabling notice. No chemical is consumed by a chore; spray chemicals are consumed only by a settled spray work order. A rejected/unqualified order is paused or queued rather than settled (stage 9/12).

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Chore, delegation and review tools exposed |
| Reachable | Pass | After hiring, all verbs reachable |
| Executed | Pass | Real handlers, Night review pass |
| Effective | Partial | Guard-chore path real; advertised spray task kind with cert is absent (SH-12) |
| Observable | Pass | Review backlog and org chart published |
| Settled | Pass | Failed pay withheld, notices with enabling tools |
| Repeatable | Not re-probed | — |

## Stage verdict

**Partially functional.** Assignment, no-show/reliability, delegation authority and review-with-pay-hold are live; the specific claim that `TASK_KIND_SPECS` contains a spray task with required specialty and certification is not true in current source (only `spray_guard`, and no certification field).
