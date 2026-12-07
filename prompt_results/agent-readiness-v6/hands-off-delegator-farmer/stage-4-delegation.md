# Stage 4 — Delegation

Assign chores and hand queued/proposed work orders to qualified hands under
manager authority.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `assign_task` (labor.ts:1090), `delegate_work_order` (delegation.ts:276), one entry each. |
| Reachable | Both require an employed worker; `delegate_work_order` also requires `externalLaborAllowed` (delegation.ts:280-282). `assign_task` validates the worker is employed and rested. |
| Executed | `delegateWorkOrder` (delegation.ts:668) validates manager, order status (`queued`/`proposed`), worker employment, fatigue/injury/illness, foreman blocklist, spend authority, qualification; then binds `operatorId` and queues a proposed order. `planChore` creates the chore ticket. |
| Effective | The scheduler, not the helper, owns progress/fuel/wear: `runScheduler` (scheduler/index.ts) consumes bound operators. `operatorQualifiedForOperation` (scheduler/index.ts:278) is the qualification gate. |
| Observable/recoverable | `delegate_work_order` emits `WORK_ORDER_DELEGATED` notice and an operations-log entry (delegation.ts:726-756); rejections carry `enablingTool` for unknown order, not-queued, exhausted and unqualified (delegation.ts:313-321). |
| Settled/durable | `operatorId` persisted on the work order; notice id is de-duplicated (`uniqueNoticeId`). |
| Repeatable/economical | Re-delegating the same worker is idempotent (`order.operatorId === workerId` returns ok, delegation.ts:694-696). |

## Per-stage trace

- **Tool/schema:** `assign_task {kind, workerId, hours?, targetId?, stopRule?, managerId?}`;
  `delegate_work_order {workOrderId, workerId, managerId?}`.
- **Registration/availability:** see matrix.
- **Handler:** `src/farmbench/tools/registry/labor.ts` (assign) and
  `src/farmbench/tools/registry/delegation.ts` (delegate).
- **Engine mutation:** task assignment ticket; `workOrders[i].operatorId` and
  `status: proposed -> queued`.
- **Scheduler/Night caller:** `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- **Persisted state/invariants:** `state.workOrders`, `state.taskAssignments`,
  notices; `assertDelegationState`.
- **Observation/alert:** delegation notice; `get_task_queue`/`get_work_orders`.
- **Ledger/NAV:** real fuel/wear/pay settle through the scheduler and labor
  system (Stage 6).
- **Source symbol:** `src/farmbench/engine/delegation.ts#delegateWorkOrder`,
  `#foremanCanAssignOrder`, `#FOREMAN_BLOCKED_OPERATIONS`,
  `src/farmbench/engine/workforce.ts#withinSpendAuthority`, `#setSpendLimit`,
  `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`.
- **Evidence class:** source-verified.

## Notes

Foremen cannot be bound to `spray`/`harvest` (delegation.ts:524), and the same
predicate is shared with the scheduler gate so the block cannot be bypassed.
`withinSpendAuthority` returns `true` when the manager has no
`spendLimitCents` set (workforce.ts:936-940); the owner and any unconfigured
foreman therefore have unlimited per-job authority until the owner calls
`set_spend_limit`. This is the documented opt-in guardrail, not a defect, but
it means the "guardrails" half of the persona is only live after explicit
configuration.
