# Stage 4 — Preemption

A higher-priority order must displace a lower-priority in-progress or queued order through a live tick path, without destroying the displaced work.

## Intent (docs)

`lat.md/scheduler.md#Scheduling loop`: "`preemptForHigherPriority` lets urgent work take resources."

## Source-verified chain

- `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority:1327-1360` targets active orders sharing the incoming order's `machineId` with strictly lower priority (`:1340-1349`), requeues them via `queueWorkOrder(order, reason)` and marks `stale:true` (`:1351-1357`). No paused state is used, so no explicit resume is required (comment `:1317-1326`).
- Live caller chain: `scheduler/index.ts#runScheduler:1127-1159` calls `preemptQueuedOrder` when `remainingSlots === 0 || machineId === undefined || operatorId === undefined`; `preemptQueuedOrder:1289-1325` finds active lower-priority orders with any bound machine (`:1298-1308`) and calls `preemptForHigherPriority` (`:1310-1319`). After preemption the dispatch loop recomputes `usedMachineIds`, `usedOperatorIds`, `remainingSlots` and retries (`:1138-1159`).
- The requeued order is picked up later by `selectNextQueuedOrder` (`index.ts:1064`), so preemption defers rather than loses work.

## Verdict

**Functional with a scope limit.** Preemption is genuinely reachable each tick, but only displaces orders bound to the incoming order's machine (Stage 8, F2); an active lower-priority order holding a different machine is never displaced even when crew slots are the scarce resource.
