# Stage 4 — Preemption

Does a higher-priority order actually displace a lower-priority one through a live path?

## Intent (docs)

`lat.md/scheduler.md#...`: `preemptForHigherPriority` lets urgent work take resources.

## Source-verified

- `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority:1327-1360` filters candidates on `order.machineId === incoming.machineId` (`:1342-1346`) and returns the displaced order to the queue with `stale:true`. If `incoming.machineId === null` it returns no preemption at all (`:1334-1336`). **[source-verified]**
- `scheduler/index.ts#preemptQueuedOrder:1289-1325` is tried when `remainingSlots === 0 || machineId === undefined || operatorId === undefined` (`:1128-1137`) and passes the candidate's bound machine. **[source-verified]**

## Verdict

**Live but narrow.** Preemption is reachable from a real tick, but it can only free the incoming machine, not a scarce crew slot held on a different machine (F2).
