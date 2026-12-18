# Stage 4 - Delegation

Persona: large-crew owner-manager with multiple foremen. Seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon (no run executed).
Verdict: **Partially functional** (owner delegation to a qualified hand works end to end at the state level and the scheduler owns progress/fuel/wear; the foreman delegation surface is not expressible through the advertised schemas and the engine never checks that a foreman delegates only to its own reports; approved leave is bypassed at binding).

## Scope

`delegate_work_order` to a qualified, rested hand under the owner or a foreman; proposed-to-queued conversion; `APPROVAL_REQUIRED`; `FOREMAN_TASK_ALLOWLIST`; no foreman re-delegation of spray/harvest; `WORK_ORDER_REASSIGNED`; scheduler-owned progress/fuel/wear; reassignment or Night-rest recovery; the `OPERATOR_EXHAUSTED` recovery hint.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `delegate_work_order` | `src/farmbench/tools/registry/delegation.ts:276`, order 120, phase `M/A/E`, available when external labour is allowed and a hand is employed | `src/farmbench/engine/delegation.ts#delegateWorkOrder` with `operatorQualifiedForOperation` | stamps `workOrders[].operatorId`; queues a proposed order | scheduler dispatch consumes the preference | work-order invariants | notice `WORK_ORDER_DELEGATED`; operations-log row | none directly (scheduler posts fuel/wear) | `src/farmbench/engine/delegation.ts#delegateWorkOrder` | source-verified |
| Reachable | proposed -> queued | `order.status === 'proposed'` flips to `queued` in the same mutation | yes | order status | next scheduler pass | work-order status transition | result `orderId` | - | `src/farmbench/engine/delegation.ts:875-880` | source-verified |
| Reachable | `APPROVAL_REQUIRED` | both `withinSpendAuthority(manager)` and `withinSpendAuthority(worker)` are checked against `delegatedJobCostCents` | refusal | no state change | - | - | code | - | `src/farmbench/engine/delegation.ts:862-868`; `src/farmbench/engine/workforce.ts#withinSpendAuthority` | source-verified |
| Reachable | foreman allowlist / spray-harvest block | `foremanCanAssignOrder` refused for `spray`/`harvest`; `foremanCanAssign` used by `assign_task` | `FOREMAN_NOT_AUTHORISED` | no state change | scheduler qualification also refuses a foreman on those operations (`src/farmbench/engine/scheduler/index.ts:303-305`) | - | code | - | `src/farmbench/engine/delegation.ts:659-688` | source-verified |
| Reachable | exhaustion refusal | fatigue >= 90, injury or illness -> `OPERATOR_EXHAUSTED` with `enablingTool: rest_worker` | refusal | no state change | - | - | hint | - | `src/farmbench/engine/delegation.ts:852-858`; `src/farmbench/tools/registry/delegation.ts:317-318` | source-verified |
| Reachable | rest recovery | `rest_worker` books `timeOffDays`; Night sheds 12 fatigue per rested night (`src/farmbench/engine/labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS`) | yes | worker `timeOffDays` | Night labour pass | time off <= 60 in the tool | `timeOffDays`, `enablingTool: delegate_work_order` | none | `src/farmbench/tools/registry/labor.ts:816-861` | source-verified |
| Executed | scheduler-owned progress | dispatch prefers the delegated hand while free and qualified, else assigns another hand and emits `WORK_ORDER_REASSIGNED` | - | progress/fuel/wear | `src/farmbench/engine/scheduler/index.ts#runScheduler` | order lastProgress fields | reassignment notice | work-order cost postings | `src/farmbench/engine/scheduler/index.ts:1277-1415` | source-verified |
| Effective | skill in settlement | `src/farmbench/engine/workforce.ts#workerSkillFactor` prices operator skill, performance and fatigue into harvest settlement | - | lot value | harvest completion | - | - | harvested lot value | `src/farmbench/engine/crop-completion-harvest.ts:1379` | source-verified |
| Not exposed | `delegate_work_order.manager_id` | declared in the generated per-tool table | handler reads it and defaults to `W-owner` | - | - | - | - | - | `src/farmbench/tools/registry/delegation.ts:289-290` | source-verified |
| Not admissible | foreman authority through the schema | `mutationToolArgKeys` drops `manager_id` because the description never says "manager" | the call always records the owner as delegator, so the foreman allowlist/spend checks never fire | - | - | - | - | - | `src/farmbench/tools/registry.ts:391-413` | source-verified |
| Reachable | no org relationship check | `delegateWorkOrder` checks `canSupervise(managerId)` but never `managerFor(state, workerId) === managerId` | a foreman can delegate to any hand | order operator | - | - | - | - | `src/farmbench/engine/delegation.ts:834-874` | source-verified |
| Reachable | leave bypass | `delegateWorkOrder` checks fatigue/injury/illness but not `timeOffDays`; `workerAvailable` is the only leave gate | a hand on approved leave can be stamped as operator | order operator | dispatch later reassigns because `operatorQualifiedForOperation` uses `workerAvailable` | `timeOffDays` on the worker | reassignment notice | - | `src/farmbench/engine/delegation.ts:852-858`; `src/farmbench/engine/labor.ts:499-510` | source-verified |

## Full trace

1. **Propose.** A crop order is created as `proposed` (or a chore order exists as `queued`). `delegate_work_order` requires the order in `queued` or `proposed`.
2. **Bind the hand.** The handler resolves `workerId`, refuses an unknown or fired hand, refuses a hand already the order's operator, refuses fatigue >= 90 / injury / illness, applies the foreman operation blocklist when `managerId` names a foreman, checks the manager's and hand's spend limits, and runs `operatorQualifiedForOperation` (skill floor, specialty, certifications, daily shift cap, CDL, spray-duty commitment).
3. **Write.** A proposed order becomes queued; the hand is stamped as `operatorId`. A `WORK_ORDER_DELEGATED` notice is emitted and an operations-log row is filed once.
4. **Dispatch.** The scheduler re-derives capacity, prefers the stamped hand while it is free and qualified, otherwise chooses another qualified hand and emits `WORK_ORDER_REASSIGNED`. It then owns progress, fuel and wear; the delegate call itself posts no field cost.
5. **Recover.** If the hand is exhausted, `rest_worker` books leave and the Night pass recovers 12 fatigue per rested night; the order can then be resumed/reassigned. The hint is therefore actionable, not a dead end (the prior CRE-02 issue is resolved in current source).
6. **Limits.** `manager_id` is filtered from the provider schema, so the foreman path cannot be selected by a schema-driven agent. Even when the key is passed at dispatch, the engine does not check that the hand reports to that foreman.

## Defects and notes

- **LCF-04 (High): foreman-led delegation is not expressible and not scoped.** `delegate_work_order.manager_id` is dropped from the provider schema, and `delegateWorkOrder` accepts any employed hand regardless of the manager's org tree. A foreman's allowlist and spend limit only apply when the caller supplies the unadvertised manager id, and even then the hand need not be one of that foreman's reports. Fix: keep `managerId` in the schema (or add a REQUIRED_TOOL_ARGS entry), and add `managerFor(state, workerId) === managerId` (owner exempt) before the spend checks.
- **LCF-09 (Medium): approved leave does not block binding.** `delegateWorkOrder` and `assign_task` both check fatigue/injury/illness but not `timeOffDays`; only `workerAvailable` does. The order is accepted, then reassigned at dispatch. Fix: use `workerAvailable(worker, ...)` in both binding paths.
- **Positive:** proposed orders convert to queued; over-limit orders return `APPROVAL_REQUIRED`; spray/harvest are blocked for foremen in both the tool and the scheduler; progress/fuel/wear stay scheduler-owned; the exhaustion hint points at a real `rest_worker` path.

## Residual risk

No order was delegated or dispatched. The scheduler preference and reassignment were verified by reading `src/farmbench/engine/scheduler/index.ts`, not by executing a tick.
