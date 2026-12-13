# Stage 6 - Dispatch loop: does `runScheduler` call the helpers and settle chosen orders?

## Design intent

`lat.md/scheduler.md#Scheduling loop`: the scheduler assigns qualified operators,
honours daylight, supports preemption and posts fuel/wear ledger costs.

## What the code does (live chain)

`createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts:2216-2260`) is
the registered tick system named `scheduler` (`src/farmbench/engine/systems.ts:171-185`).
Its `run` derives live resources (`index.ts:2219-2232`), phase capacity
(`:2233`), then calls `runScheduler` (`:2452`) with the field-hour window, clock,
resources, crops, seed and equipment.

Inside `runScheduler` (`index.ts:679`):

- resource truth: `capacityResourcesForState` (`:700`),
- reserve: `resolveOverheadReserveHours` / `crewSlotsAfterReserves` (`:735-745`),
- active progression in `sortWorkOrders` order (`:764`),
- queued dispatch via `selectNextQueuedOrder` (`:1228`),
- preemption via `preemptQueuedOrder` (`:1296`),
- completion is settled: `advanceWorkOrder` per order, effects applied
  (`:1531-1551`), operator hours recorded (`:1540-1550`), ledger costs posted by
  the system wrapper (`index.ts:2452-2490`, fuel/wear described in
  `lat.md/scheduler.md#Scheduling loop`).

## What works

All three arbitration helpers (`sortWorkOrders`, `selectNextQueuedOrder`,
`preemptForHigherPriority` through `preemptQueuedOrder`) are called by the live
loop, and chosen orders are actually advanced and completed with effects and
settlement - not merely marked. The loop also re-checks trafficability, truck
slots and machine capability before binding (`index.ts:1236-1290`).

## What is broken or missing

- The loop's fairness inputs are invisible: the aging constant and per-order
  waits are not in any observation (stage 5).
- The loop sorts active orders by priority, but an active order's progress also
  depends on claimed machine/operator sets; a lower-priority active order can
  still progress while a higher one is blocked, which is good for throughput but
  means "priority" never hard-orders active work. Not documented.
- No runtime evidence in this audit that a full 365-day dispatch loop keeps
  every enterprise progressing (not re-probed).

## How to fix

Document the loop's actual ordering and fairness, and expose queue age. For
season evidence, add a fixed-seed scenario with two enterprises queuing orders and
assert both make progress (see stage 8).

## Runtime status

Not re-probed.
