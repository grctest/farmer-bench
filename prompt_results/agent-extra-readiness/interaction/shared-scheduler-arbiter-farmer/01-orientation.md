# Stage 1 - Orientation: can the agent see queued orders, priorities and owners before dispatch?

## Design intent

The agent should be able to inspect the shared queue - each order's priority,
status, enterprise identity and wait - before submitting or reordering work.
`lat.md/scheduler.md#Scheduling loop` describes the queue as the shared
arbitration point.

## What the code does

- `get_observation` returns `workOrders` and `workOrderIds` from the work-order
  slice of the observation (`src/farmbench/engine/observe-views.ts:4190-4222`),
  typed as `WorkOrderObservation` (`src/farmbench/engine/observe.ts:1653-1682`)
  which includes `priority`, `dueDay`, `machineId`, `operatorId`, `domain`,
  `enterpriseId`, pause fields and `stale`.
- `Observation.capacity` reports active/queued/paused counts and machine/crew
  slots (`observe.ts:2262-2274`), and `get_action_capacity`
  (`src/farmbench/tools/registry/scheduler.ts:199-211`) reports phase capacity
  from `capacityResourcesForState` + `phaseCapacity`.
- The carry-over view adds `pausedDays`, `machineHoldRemainingDays`,
  `overdueDays`, `overdueBumps`, `bumpCap`, `autoCancelDays` and
  `windowOpen` per paused/overdue order (`observe.ts:3129-3165`).
- `reorder_work_order` is advertised (`registry/scheduler.ts:532-580`) and its
  result returns the new `resumeOrder`.

## What works

The queue is inspectable: priority, wait-relevant fields and the overdue bump
budget are all on the observation, so an agent can see a starved order before it
acts. `enterpriseId` is displayed when set (`observe-views.ts:4208-4210`).

## What is broken or missing

- `enterpriseId` is always the field id (finding F1), so the "owner" the agent
  sees is a field, not an enterprise; two orders from different enterprises on
  the same field are indistinguishable.
- Priority is 0 for every order until the agent manually reorders or an order
  goes overdue (F2), so the orientation view rarely shows a meaningful priority
  spread.
- The starvation bypass and round-robin policy are not documented in
  `lat.md/scheduler.md`, so an agent reading the docs cannot predict the observed
  order (F3).

## How to fix

Populate a real `enterpriseId` at creation, document the fairness policy, and
expose `queueWaitTicks` per order in the observation (it exists:
`work-orders.ts:1649-1658`) so the agent can see aging directly.

## Runtime status

Not re-probed.
