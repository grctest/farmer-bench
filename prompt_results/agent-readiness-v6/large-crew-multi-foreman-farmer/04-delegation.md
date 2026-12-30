# Stage 4 — Delegation

Scope: `delegate_work_order` to a qualified, rested hand under the owner or a foreman; proposed→queued
conversion; `APPROVAL_REQUIRED`; `FOREMAN_TASK_ALLOWLIST`; no foreman re-delegation of spray/harvest;
`WORK_ORDER_REASSIGNED`; scheduler-owned progress/fuel/wear; reassignment / Night-rest recovery; the
`OPERATOR_EXHAUSTED` recovery hint for hired hands.

Evidence class for the whole stage: **source-verified**.

## Evidence matrix

| Gate | Tool / action | Schema (provider, generated) | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Symbol |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `delegate_work_order` | generated: `work_order_id`, `worker_id`, `manager_id` (camel accepted by alias-expanded validation) | `order 120`, `phase M/A/E`, `available: externalLaborAllowed && an employed worker exists` | `delegateWorkOrder(state, order, worker, manager, operatorQualifiedForOperation)` | sets `order.operatorId`, proposed→`queued`, appends `WORK_ORDER_DELEGATED` notice + operations-log entry (once-keyed) | scheduler prefers the delegated hand each tick (`scheduler/index.ts:1290`); emits `WORK_ORDER_REASSIGNED` when unavailable | `state.workOrders[].operatorId`; `state.notices`; `extendedSystems.operationsLog` | rejection data with `enablingTool` per code | none (scheduler owns fuel/wear) | `src/farmbench/tools/registry/delegation.ts:279`, `src/farmbench/engine/delegation.ts:845` |
| Gate | Qualification | — | — | `isQualified` → `operatorQualifiedForOperation` | — | re-checked every tick at dispatch | — | `OPERATOR_NOT_QUALIFIED` → `enablingTool: manage_workforce` | — | `src/farmbench/engine/scheduler/index.ts:275` |
| Gate | Foreman scope | — | — | `managerFor(state, workerId) !== managerId` → `NOT_TASK_MANAGER` (owner exempt) | — | — | — | — | — | `delegation.ts:868` |
| Gate | Foreman op blocklist | — | — | `foremanCanAssignOrder(operation)` → `FOREMAN_NOT_AUTHORISED` for `spray`/`harvest` | — | — | `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` | observation `foremanBlockedOperations` | — | `delegation.ts:700`, `:708` |
| Gate | Spend authority | — | — | `withinSpendAuthority(manager)` and `withinSpendAuthority(worker)` → `APPROVAL_REQUIRED` (`enablingTool: set_autonomy_policy`) | — | — | `workerSeams[].spendLimitCents` | — | — | `workforce.ts#withinSpendAuthority` |
| Gate | Exhaustion | — | — | `fatigue>=90 || injury || illness` → `OPERATOR_EXHAUSTED` | — | — | — | `enablingTool: rest_worker` | — | `delegation.ts:880` |
| Recovery | `rest_worker` | generated (`worker_id`) | `order 47.05`, `available: employed workers` | books `timeOffDays` | — | Night: `timeOffDays--`, fatigue −12, morale +5 | `WorkerState.timeOffDays` | returns `timeOffDays`, `enablingTool: delegate_work_order` | none | `registry/labor.ts:815`, `labor-system.ts:765` |
| Exposed | `get_task_queue` / `get_delegation_status` | generated | read-only, always available | same `delegationView` | — | — | reads | supervisors + lifecycle tasks | — | stage 2 |

## Trace — the delegation loop

1. **Preconditions.** The order must be `queued` or `proposed`; anything else returns
   `WORK_ORDER_NOT_QUEUED` (recovery hint `activate_work_order` — see CRE6-04). The worker must be
   employed. A foreman delegator must be the worker's standing manager (`NOT_TASK_MANAGER` otherwise);
   the owner is exempt. The foreman may not hand off `spray` or `harvest` (`FOREMAN_NOT_AUTHORISED`).
2. **Qualification.** `operatorQualifiedForOperation` enforces: field-work skill floor, the mapped
   production specialty (earned `sprayer_applicator` + `wps_handler` satisfies `spray_hand`), the
   specialty's `minSkill`, the 1.5× daily shift cap, `workerAvailable` (injury/illness/leave/fatigue),
   and spray-duty commitment. It is the same gate the scheduler re-checks every tick.
3. **Spend authority.** `delegatedJobCostCents(order.acres)` is `max(5,000c, acres × 1,800c)`; it must fit
   both the manager's and the worker's `spendLimitCents` (an absent seam limit means unlimited).
4. **Queueing.** A `proposed` order is converted to `queued` with `operatorId = workerId`. A single
   `WORK_ORDER_DELEGATED` notice (unique id via `uniqueNoticeId`) and — once — a
   `work_order_delegated` operations-log entry are appended. Idempotent: re-delegating to the same hand
   returns the state unchanged (`delegation.ts:866`).
5. **Dispatch.** `runScheduler` computes `preferredOperator` from `order.operatorId`, preferring it when
   free and still qualified, else picks the first qualified free hand and emits `WORK_ORDER_REASSIGNED`
   (`scheduler/index.ts:1424`). The scheduler owns progress, fuel and wear.
6. **PAUSE / reassignment recovery.** An operator pause is never auto-resumed; the scheduler re-checks the
   bound hand each tick and pauses an active order when the hand becomes exhausted, injured or ill
   (`scheduler.md#Carry-over and resume`). Recovery is `rest_worker` (advertised) then
   `delegate_work_order` / `resume_work_order`.
7. **Observation.** `CrewReadinessObservation.qualifiedOperations` lists the operations each hand can
   bind right now (`observe.ts:2589`); `get_action_capacity` publishes `crewSlots`/`crewHours` after
   reserves and `availableSlotsFor` is the single slot formula (`capacity.ts:665`); paused work-order
   recovery messages name the enabling tool (`observe-views.ts:7499`).

## Findings

- **CRE6-03 (Medium)** — no `supervisorAvailable(managerId)` gate: an exhausted/injured/on-leave foreman can
  still be named as the delegating manager, unlike `assignReport` and `verifyTask` (both `MANAGER_EXHAUSTED`).
- **CRE6-04 (Medium)** — `WORK_ORDER_NOT_QUEUED` advertises `activate_work_order` even for `paused_*` orders
  whose real recovery is `resume_work_order`.

## Stage verdict

**Partially functional (source-verified).** The gate stack (scope → exhaustion → op blocklist → spend
→ qualification) is complete except for the manager-availability edge, and the recovery hint for
`OPERATOR_EXHAUSTED` is a real path (`rest_worker` → fatigue recovery) rather than a dead end.
