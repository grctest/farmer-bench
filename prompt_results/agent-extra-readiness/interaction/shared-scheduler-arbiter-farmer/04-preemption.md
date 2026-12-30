# 04 — Preemption

## Scope

Trace `preemptForHigherPriority`; does a higher-priority order actually displace an in-progress or queued lower-priority one through a live path?

## Contract

`lat.md/scheduler.md#Scheduling loop`: "`preemptForHigherPriority` lets urgent work take resources." `lat.md/scheduler.md#Economy, information and capacity`: "preemption leaves resumable orders".

## Source trace

- `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority` (line 1682) takes the full order list, an incoming `{id, priority, machineId, operatorId}`, and the clock day/year. For every order that is `active`, holds the same machine or operator, has strictly lower priority, and is not the incoming order, it calls `queueWorkOrder(order, "preempted by higher-priority order <id> ...")` — which releases machine and operator bindings — and stamps `stale: true`.
- Live caller chain: `runScheduler` queued dispatch loop (`src/farmbench/engine/scheduler/index.ts:1324`) → `preemptQueuedOrder` (index.ts:1647) → `preemptForHigherPriority` (index.ts:1716). `preemptQueuedOrder` filters `active`/`paused_operator` holders with `order.priority < incoming.priority` (or squad starvation at equal priority), sorts candidates by priority then id, and calls `preemptForHigherPriority` for an active candidate. It is therefore reachable from a live tick, not advisory.
- Tool-level preemption happens implicitly: the agent does not call a preempt tool; it just queues/activates a higher-priority order (e.g. sets priority via `reorder_work_order`) and the next tick preempts.

## Evidence (`probe-verified`, seed 1)

State: one active priority-0 `till` order (40 acres) on `chisel_plow_12ft` and one queued priority-10 `till` order; two machines, one crew. After one `runScheduler` tick:

```
WO-LOWA status=queued reason="preempted by higher-priority order WO-HIGH (day 0:1)" progress=35%
WO-HIGH status=active machine=chisel_plow_12ft
```

The lower-priority holder really was displaced, kept its 35% progress, and the high-priority order took the machine.

## What works

- Preemption is reachable from the live scheduler tick and mutates real state (`queueWorkOrder` + release bindings + `stale: true`).
- The displaced order is resumable: `queueWorkOrder` keeps progress and sets the reason; the `sortPausedOrdersForResume`/resume paths can later re-activate it.

## What is broken or missing

- **Preemption ignores queue-wait fairness.** `preemptForHigherPriority` compares only `order.priority >= incoming.priority`; a holder that was just promoted by the `STARVATION_WAIT_TICKS` escape is preempted like any other active order. This is the root cause of the starvation defect (F1, [07-starvation-check.md](07-starvation-check.md)).
- A preemption on a `paused_operator` holder is handled by `preemptQueuedOrder` directly (not by `preemptForHigherPriority`), and it also ignores queue age.
- There is no observation field telling an agent that a work order was preempted other than `pausedReason` on the order (visible in `get_observation`).

## Fix

In `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority`:

- Pass the current tick (or a `protect` predicate) and skip candidates whose queue age at activation is at least `STARVATION_WAIT_TICKS`, or that were starvation-promoted in the current phase.
- Mirror the same guard in `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder` for the `paused_operator` branch.
- Add a regression test under `tests/unit/engine/` that queues a low-priority order, holds the slot for ≥ `STARVATION_WAIT_TICKS`, then feeds higher-priority work and asserts the low order gets at least one progress tick.

Evidence class: `source-verified` + `probe-verified (seed 1)`.
