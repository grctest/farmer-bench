# Stage 3 - Preemption

Does `preemptForHigherPriority` pause a lower-priority active order on the same machine, mark it stale and release the machine?

## What works

`preemptForHigherPriority` (`src/farmbench/engine/scheduler/work-orders.ts:1606-1646`):

- Validates `currentDay` and returns unchanged when the incoming order names neither a machine nor an operator (`:1615-1622`).
- For each order that is `active`, holds the incoming machine or operator, has strictly lower priority, and is not the incoming order itself, it calls `queueWorkOrder(order, ...)` and stamps `stale: true` (`:1624-1643`).
- `queueWorkOrder` (`:774-792`) asserts the `active -> queued` edge and goes through `withReleasedBindings`, clearing both `machineId` and `operatorId`, so the machine is released by the same single release authority that `RESOURCE_HOLDING_STATUSES` documents (`:759-771,1713-1734`).
- The caller `preemptQueuedOrder` (`src/farmbench/engine/scheduler/index.ts:1570-1615`) sorts candidates deterministically (priority asc, id), filters by `canUse`, tries each candidate, and returns the first successful preemption; the dispatch loop retries the queued order afterwards (`:1577-1615`).
- Progress/coverage is preserved because the order is only downgraded, not reset.

## What is broken or missing

- Preemption only considers `active` holders (`:1577-1586`). A `paused_weather`/`paused_operator`/`paused_zone_blocked` order still holds its machine (`RESOURCE_HOLDING_STATUSES`, `work-orders.ts:1724-1730`), so a high-priority queued order cannot preempt it; it waits until resume, the 5-day machine hold release (`MACHINE_HOLD_DAYS`, `carry-over.ts`) or the 21-day auto-cancel. Bounded, but a real delay.
- Preemption is by priority only; the starvation override in `selectNextQueuedOrder` is not applied to preemption, so a low-priority long-waiting order cannot preempt.

## How to fix

- Include paused holders in the preemption candidate set (or release the machine of a long-paused order earlier), and optionally apply the 40-tick starvation rule to preemption.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:759-792,1606-1646,1713-1734`; `src/farmbench/engine/scheduler/index.ts:1570-1615`; `src/farmbench/engine/scheduler/carry-over.ts` (`MACHINE_HOLD_DAYS`, `AUTO_CANCEL_PAUSED_DAYS`).
- `lat.md/scheduler.md#Scheduling loop`.
- Runtime: not re-probed.
