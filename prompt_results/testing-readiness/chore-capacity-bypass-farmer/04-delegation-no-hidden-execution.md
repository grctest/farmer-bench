# Path 4 - No hidden execution through delegation

Claim under test: `delegateWorkOrder` must not complete work that capacity would
refuse (`lat.md/community-welfare.md#Owner work capacity`,
`lat.md/scheduler.md#Scheduling loop`).

## What the docs promise

- The scheduler still owns progress, fuel and wear after delegation; it prefers
  the delegated hand while free and qualified (`lat.md/scheduler.md#Scheduling
  loop`).
- Manual activation/resume re-binds an operator through the same availability
  and qualification gate (`lat.md/scheduler.md#Carry-over and resume`).

## What the source does (source-verified)

- `delegateWorkOrder` (`delegation.ts:823`) validates manager, order status
  (`queued|proposed`), worker employment/availability, foreman authority and
  both spend limits; on success it copies `state.workOrders`, writes
  `operatorId`, flips `proposed -> queued`, adds a notice and an operations-log
  entry. It never calls `advanceWorkOrder`, `completeWorkOrder`, the field
  operation handlers, or posts ledger entries.
- Progress, fuel and wear are applied later by
  `src/farmbench/engine/scheduler/index.ts#runScheduler`, which applies
  `machineCapabilityVerdict`, crew-hour capacity and fatigue gates to the
  queued order.
- Delegating a `proposed` order does queue it, but with no machine bound by the
  delegation itself; dispatch still refuses without a capable, free machine.

## Observed state changes

`workOrders[i].operatorId`/`status`, one notice, one operations-log row.
`taskAssignments` is untouched (that is the separate `assign_task` path).

## Rejection codes

Same set as path 3; `WORK_ORDER_NOT_QUEUED` for terminal orders.

## Score effect

None until the scheduler actually executes the order.

## Verdict

PASS (source-verified). Delegation changes who is preferred as operator, not
what the engine will let run.
