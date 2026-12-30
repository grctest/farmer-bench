# Queue selection

## Scope

Does `selectNextQueuedOrder` pick the next eligible order instead of skipping it?

## Contract

- `lat.md/scheduler.md#Scheduling loop`: "Dispatch order comes from deterministic `sortWorkOrders` priority." "[[...selectNextQueuedOrder]] chooses orders; ... preemption lets urgent work take resources."
- `selectNextQueuedOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1767-1790`) returns the queue head, but first drains any order above `STARVATION_WAIT_TICKS` (40) so a stream of higher-priority work cannot starve an enterprise.
- `sortWorkOrders` ranks higher numeric priority first, then due day, age and stable id (`src/farmbench/engine/scheduler/work-orders.ts:1595`).
- The one live caller is the dispatch loop at `src/farmbench/engine/scheduler/index.ts:1256`. That loop removes each attempted order from its local `pendingQueued` list and `continue`s when no eligible operator/machine binds, so an ineligible head does not block later eligible orders in the same tick.

## Runtime evidence (seed 1)

Probe: `probes/probe-queue.seed1.ts|out`. Focused test: `tests/unit/engine/queue-discipline.test.ts` (12 pass, 0 fail).

- Pure selection: with `WO-HIGH` priority 5 and `WO-LOW` priority 0, `selectNextQueuedOrder` returned `WO-HIGH`. With an order older than 40 ticks, it returned `WO-OLD`. Empty queue returned `null`.
- Ineligible head: `WO-SPRAY` (priority 5) had no qualified operator (owner deliberately fatigued; the hired tiller had no spray certs). `WO-TILL` (priority 0) was eligible for `W-TILL`. After one dispatch tick:
  - `WO-SPRAY`: `status: "queued"`, `operatorId: null`, `progressPct: 0`.
  - `WO-TILL`: `status: "active"`, `operatorId: "W-TILL"`.
- Two eligible orders: `WO-HEAD` (priority 5) bound to `W-owner`; `WO-TAIL` (priority 0) stayed `queued`. A qualified order is never skipped in favour of a lower-priority one.

## What works

- Priority and fairness selection are deterministic and unit-tested (existing queue-discipline suite).
- The dispatch loop advances past an ineligible order without dropping it from the persisted queue; the ineligible order remains queued.
- A lower-priority eligible order still binds in the same tick when the head is ineligible.
- The selected order retains its delegated hand preference when qualified (`preferredOperator` path in the dispatch loop), and reassignment emits `WORK_ORDER_REASSIGNED`.

## What is missing

- `selectNextQueuedOrder` itself knows nothing about eligibility; eligibility is applied by the caller loop. That is a clean separation, not a correctness fault, but it means the selector alone is not the qualification gate — an agent auditing the function should read `runScheduler`'s dispatch block (`src/farmbench/engine/scheduler/index.ts:1248-1450`).
- The starvation clock counts from `createdTick` even while an order is ineligible, so an ineligible order can be picked first each tick; the loop still drains every other eligible order.

## Verdict

**Works.** The next eligible order binds, and no qualifying order is skipped.

