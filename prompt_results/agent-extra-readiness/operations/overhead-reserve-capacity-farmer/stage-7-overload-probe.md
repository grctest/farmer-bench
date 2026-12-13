# Stage 7 - Overload probe

Source-traced overload behaviour of the dispatch loop (`src/farmbench/engine/scheduler/index.ts#runScheduler`).

## Behaviour when demand exceeds slots

- Active orders are sorted deterministically (`sortWorkOrders`, `index.ts:763-765`) and iterated with a shrinking `availableSlots` (see `:809-829`).
- When `availableSlots === 0`, or the order's machine/operator is already claimed, the order is queued: `byId.set(order.id, queueWorkOrder(order, 'phase_capacity'))` (`index.ts:815-818`).
- Truck operations additionally queue while `truckSlotsInUse >= truckSlots` (`index.ts:819-826`, `:1242-1247`).
- Preemption: when slots are unavailable, `preemptQueuedOrder` can displace a lower-priority held order and then recompute `remainingSlots` (`index.ts:1313-1345`), so a high-priority order is not starved by a bound low-priority one.
- The parsed crew-hour budget is shared across binding orders so total progressed hours never exceed it (`index.ts:806-834`).

## What works

The scheduler queues rather than over-binding on all three bounds (machine, operator, truck) and on the hour budget; queued orders carry the `phase_capacity` reason.

## What is missing

The agent-facing capacity report does not show the truck or operator bindings that caused the queueing (F1), so the agent must infer the binding limit from work-order statuses in the observation.
