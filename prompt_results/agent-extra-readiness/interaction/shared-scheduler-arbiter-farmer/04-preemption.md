# Stage 4 — Preemption

## Question

Trace `preemptForHigherPriority`: does a higher-priority order actually displace a lower-priority one through a live path, and what happens to the displaced order?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop`: `preemptForHigherPriority` "lets urgent work take resources." `lat.md/scheduler.md#Carry-over and resume`: paused orders carry forward with bounded auto-cancel and explicit resume rules; operator pauses are never auto-resumed.

## What works

- `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority:1158-1194` is live, not advisory. Chain: `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder:702-738` calls it at line 723 when a queued order cannot dispatch; `runScheduler` calls `preemptQueuedOrder` at line 584. Grep confirms these are the only production call sites, and both are inside the live dispatch tick.
- The pure function behaves as documented. `probe-units.ts` `preempt`: incoming priority 9 on machine `M1` displaced active `LOWACTIVE` (priority 2) → `{preemptedIds:["LOWACTIVE"]}`, and the displaced order became `paused_operator`, `machineId:null`, `stale:true`, reason `preempted by higher-priority order INCOMING`; the unrelated `OTHER` on `M2` was untouched. `preemptNullMachine` returned `[]`, so a null incoming machine is a no-op.
- `preemption` probe effect list shows the higher-priority queue entry does reach `active` after preemption.

## What is broken or missing for an AI agent

- **The displaced order is permanently stranded.** `preemptForHigherPriority` writes `status:'paused_operator'`, `machineId:null`, `stale:true` (work-orders.ts:1182-1191). Every resume path misses it:
  - `runScheduler#resumeWeatherPausedOrders:766-790` re-binds a stale machine only for `paused_weather`/`paused_zone_blocked` (filter at 769-772) — `paused_operator` is excluded, so the `stale:true` flag is inert for preempted orders.
  - `runScheduler`'s repaired-machine recovery (853-912) resumes `paused_operator` only when `pausedReason === 'machine breakdown'` **and** `machineId !== null` (858-860) — a preempted order has neither.
  - `resumeWorkOrder` (work-orders.ts:553-578) throws when `machineId === null` (565-567).
  - Through the public tool surface the probe found `resume_work_order` → `false/WORK_ORDER_PAUSED` and `activate_work_order` (even with a fresh `machine_id`) → `false/VALIDATION_ERROR`: `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder:725-734` calls `resumeWorkOrder(order, ...)` on the original order whose `machineId` is still null.
  - `probe-preempt-strand.ts` observed the displaced order at `paused_operator` for **15 of 15** subsequent ticks with no agent action, and after both manual resume attempts.

This is a direct contradiction of "prioritized without starvation": the low-priority order not only waits, its progress is permanently destroyed by the preemption meant to make room for urgent work. The night auto-cancel (`AUTO_CANCEL_PAUSED_DAYS = 21`) eventually removes it, but only after it has been dead weight for three weeks.

## Fix

1. Change `preemptForHigherPriority` to release the displaced order to `queued` (with `machineId:null`, `stale:true`, and a `pausedReason` recorded for the agent) instead of `paused_operator`. The normal `selectNextQueuedOrder` dispatch path then rebinds it when the high-priority work clears — this is the smallest change that restores "eventually runs."
2. If `paused_operator` must be retained, extend `resumeWeatherPausedOrders`' stale machine-rebind loop (index.ts:766-790) to include `paused_operator` orders with `machineId === null`, and make `activateOperationWorkOrder` rebind the provided `machine_id` onto the order before calling `resumeWorkOrder`.
3. Add a regression test that a preempted lower-priority order returns to `active`/`complete` within N ticks after the higher-priority order clears, both with and without agent action.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority:1158-1194,1182-1191`, `#resumeWorkOrder:553-578,565-567`; `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder:702-738`, `#runScheduler:584`, `#resumeWeatherPausedOrders:766-790,853-912`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder:725-734`; probe `probe-units.ts` field `preempt` / `preemptNullMachine`, probe `probe-preempt-strand.ts` fields `afterPreempt`, `autoResumeStatuses`, `manualResume`.
