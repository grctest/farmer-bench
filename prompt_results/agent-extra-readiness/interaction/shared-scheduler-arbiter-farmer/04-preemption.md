# Stage 4 — Preemption

**Question:** does a higher-priority order actually displace an in-progress or
queued lower-priority one through a live path, or is `preemptForHigherPriority`
an advisory helper?

## Live caller chain

- `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority`
  (lines 1646–1688) preempts **active** orders that hold the incoming order's
  machine or operator and whose `priority < incoming.priority`, except the
  incoming order itself. The displaced order goes through `queueWorkOrder`
  with a reason, is marked `stale: true`, and keeps every worked hour;
  bindings are released.
- It is called from
  `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder` (lines 1624–1692,
  call at 1676–1686).
- `preemptQueuedOrder` is called from the **live queued-dispatch loop** in
  `index.ts#runScheduler` at lines 1309–1335, when a selected queued order
  cannot get a slot/operator/machine. `canUse` prevents preempting for a
  resource the incoming order cannot use.
- `preemptQueuedOrder` also handles **squad rotation**: a same-priority holder
  can be demoted via `queuePreemptedHolder` (index.ts:1604–1618, 1661–1675)
  when its squad ran more recently than the incoming order's squad. The squad
  context is built from `squadIdForOperator` (`index.ts:743–762, 1325–1334`).
- Preempted orders re-enter the queue and are visible to
  `selectNextQueuedOrder`; `resumeWeatherPausedOrders` rebinds a stale machine
  to a free compatible one (`index.ts:1731–1764`, via
  `carry-over.ts#reassignStaleMachine`).

`lat.md/scheduler.md#Scheduling loop` says "preemptForHigherPriority lets
urgent work take resources" (line 61) and `lat.md/scheduler.md#Economy,
information and capacity` says "preemption leaves resumable orders" (line 172).
Both match the code.

## What works

- **Preemption is not advisory.** The helper has a live caller in a real tick
  (`createSchedulerSystem` → `runScheduler` → queued loop →
  `preemptQueuedOrder` → `preemptForHigherPriority`). This disproves the
  prompt's suspected "advisory-only" seam.
- Displacement is resumable, not destructive: progress and coverage survive,
  bindings are released, and the stale flag drives machine handover.
- The `canUse` predicate stops an order from stealing a machine or operator it
  cannot actually operate, and qualification is rechecked for the would-be
  operator (`index.ts:1314–1323`).

## What is broken / missing

1. Preemption ranks purely by numeric priority and (for squad rotation) by
   squad last-run tick. **Enterprise identity and queue age are not inputs.**
   A low-priority enterprise's active order can be displaced repeatedly by
   higher-priority arrivals; it only regains dispatch priority through the
   40-tick starvation escape in `selectNextQueuedOrder` (stage 5).
2. A preempted order keeps its original `createdTick`, so its `queueWaitTicks`
   is measured from creation, not from the moment it was demoted. In practice
   this favours an older preempted order (it reaches the escape sooner), but
   the docs do not state this and the observation `fairness.waitTicks` uses
   the same definition — an agent may misread it as "time in queue."
3. `preemptForHigherPriority` is exported and reachable from the root API
   barrels (see `lat.md/api-barrels.md`); direct callers bypass the
   `canUse`/squad guards that only `preemptQueuedOrder` applies. This is a
   documentation/clarity seam, not a live-engine defect.

## Fix

- Add an age (and optionally enterprise) term to `preemptQueuedOrder`'s
  candidate sort so a repeatedly-preempted low-priority order is not always
  the first victim: e.g. sort by `priority` then by `queueWaitTicks` desc.
- Document in `lat.md/scheduler.md#Carry-over and resume` that `waitTicks` is
  measured from `createdTick`, and consider adding a `queuedAtTick` stamp for
  an honest "time in queue."
- Keep the live path as the only documented entry point; mark direct uses of
  `preemptForHigherPriority` as engine-internal.
