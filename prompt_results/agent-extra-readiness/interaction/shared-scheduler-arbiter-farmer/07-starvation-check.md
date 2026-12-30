# 07 — Starvation check

## Scope

With strict priority, confirm late-submitted or low-priority enterprise orders eventually run rather than being starved forever.

## Contract

`lat.md/scheduler.md#Carry-over and resume` promises overdue orders get a nightly priority bump up to `OVERDUE_BUMP_CAP` and are auto-cancelled at `OVERDUE_AUTO_CANCEL_DAYS` so "stalled work does not pin queue head". The code additionally implements a starvation escape (`STARVATION_WAIT_TICKS = 40`) in `selectNextQueuedOrder`, which is not mentioned in `lat.md/scheduler.md`.

## Source trace

Three anti-starvation mechanisms exist:

1. **Queue-age escape**: `selectNextQueuedOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1767`) returns the longest-waiting queued order once `queueWaitTicks(order, currentTick) >= STARVATION_WAIT_TICKS` (40 ticks = 10 days at 4 ticks/day).
2. **Overdue priority bump**: Night pass in `runScheduler` (`src/farmbench/engine/scheduler/index.ts:2415-2445`) adds +1 priority per night up to `OVERDUE_BUMP_CAP = 7` (`carry-over.ts:137`) for dated overdue orders, and cancels at `OVERDUE_AUTO_CANCEL_DAYS = 21` (`carry-over.ts:128`).
3. **Same-priority enterprise round-robin**: `sortWorkOrders` (work-orders.ts:1595).

Crucially, `preemptForHigherPriority` (work-orders.ts:1682) revived from `preemptQueuedOrder` (scheduler/index.ts:1647) compares only `order.priority >= incoming.priority`; it has no notion of queue wait or starvation promotion.

## Evidence (`probe-verified`, seed 1)

**Isolated selector:** at 39 ticks `selectNextQueuedOrder` returns the priority-9 order; at 40 ticks it returns the priority-0 `WO-LOW` (`createdTick = 0`) — the escape fires. Good.

**Live loop with steady high-priority load:** `WO-LOW` (priority 0, created tick 0); a fresh priority-9 order is queued every tick; one crew/two machines.

```
after 60 ticks with steady high-priority arrivals:
WO-LOW status= queued progress= 0.0% maxObservedProgress= 0.0%
queued count= 16
```

Mechanism: at tick 40+ `runScheduler` selects `WO-LOW`, does `reserveWorkOrder` + `activateWorkOrder` (state now active), then continues the same `pendingQueued` loop. The next queued priority-9 order finds no free slot (`remainingSlots === 0`), calls `preemptQueuedOrder`, and `preemptForHigherPriority` moves `WO-LOW` straight back to `queued` with 0 progress. `WO-LOW` never begins a tick in `active`, so the active loop never advances it.

## What works

- Priority ordering and the starve-to-escape selection exist and fire in isolation.
- Dated orders still get the nightly overdue bump and eventual auto-cancel.

## What is broken

**The starvation guarantee fails under continuous higher-priority load.** The escape is undone within the same dispatch pass, so a low-priority order can remain at 0% indefinitely even past the 40-tick threshold. This is the central finding (F1) for this audit lens.

Related gaps:

- `STARVATION_WAIT_TICKS` has no test coverage (`rg STARVATION_WAIT_TICKS tests/` returns nothing), so the flaw was not caught.
- The overdue bump and auto-cancel only apply to dated orders of the form `start_work_order` typically creates (`createOperationWorkOrder` in `registry-work-orders.ts` does not stamp `dueDay`; only planting/herd/fish paths do), so the overdue valve does not help most generic field orders.
- `lat.md/scheduler.md` does not document the starvation escape or its threshold.

## Fix

1. **Protect the starvation-promoted holder.** In `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority`, add a parameter (e.g. `currentTick`) and skip any candidate whose queue age at selection was `>= STARVATION_WAIT_TICKS`, or that was starvation-promoted in the same phase. Thread it through `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder` (call site at 1324) and apply the same guard to the `paused_operator` branch.
   - Minimal alternative: in `runScheduler`, after activating a starvation-promoted order in the queued loop, `break` out of the queued loop for that tick so it cannot be preempted before the next tick's active pass.
2. **Add a regression test** in `tests/unit/engine/` that runs the live scheduler with a continuous higher-priority feed and asserts the low-priority order reaches `progressPct > 0` after `STARVATION_WAIT_TICKS`.
3. **Document `STARVATION_WAIT_TICKS` and the fairness readout** in `lat.md/scheduler.md#Scheduling loop` / `#Carry-over and resume`.

Evidence class: `source-verified` + `probe-verified (seed 1)`.
