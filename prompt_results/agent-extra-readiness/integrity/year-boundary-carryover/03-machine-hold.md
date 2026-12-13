# Stage 3 - Machine hold

Hold a machine so `MACHINE_HOLD_DAYS` is keyed and elapsing.

## What works

- `MACHINE_HOLD_DAYS = 5` (`carry-over.ts:93`).
- `isStale(order, currentDay, currentYearIndex)` returns true only for a paused order whose `pausedDays` exceeds the hold (`carry-over.ts:403-412`), and `releaseStaleMachine` clears the machine binding while leaving the order paused (`carry-over.ts:415-440`).
- `pausedDays` is absolute-day based when the year index is present (stage 2), so a hold started on day 363 of year 0 and checked on day 2 of year 1 has elapsed 4 days - the hold survives the boundary.
- The Night scheduler calls `releaseStaleMachine(carried, completedClock.day, completedClock.yearIndex)` (`scheduler/index.ts:2304-2308`), and `get_work_order_status` surfaces `machineHoldRemainingDays = max(0, MACHINE_HOLD_DAYS - age)` (`observe.ts:3140-3147`), so the agent sees the remaining hold.
- The hub bounds paused-order state through `assertWorkOrders` (`invariants.ts:835-964`).

## What is missing

- Nothing specific to the boundary. The legacy no-year fallback (`Y-01`) affects the hold the same way it affects the TTL: a restored legacy order would show a reset hold.

## Verdict

Functional.
