# Stage 7 - Overload probe

With more orders than slots, does the scheduler queue rather than over-bind?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Queue status and `get_action_capacity` counts. |
| Reachable | Yes | More queued/active orders than slots. |
| Executed | Yes | Night dispatch loop (`index.ts`, 775-780). |
| Effective | Yes | `availableSlots` decremented per active order; zero queues. |
| Observable | Yes | `queued`, `pausedWeather`, `active`, `pausedOrders` in the tool; `phase_capacity` queue reason. |
| Settled/durable | Yes | Work-order status persisted in state. |
| Repeatable | Yes | Deterministic sort. |

## Trace

- **Slots:** `availableSlots = max(0, min(machines - boundMachines, bookingCrewSlots - boundOperators))` (`index.ts`, 767-773).
- **Loop:** `for (const order of active) { if (availableSlots === 0) { queueWorkOrder(order, 'phase_capacity'); continue; } availableSlots -= 1; ... }` (775-780).
- **Tool:** `queued`/`active`/`pausedWeather` counts (`scheduler.ts`, 234-242).
- **Source symbol:** `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- **Evidence class:** source-verified.

## Result

Functional. Excess active orders are queued with reason `phase_capacity`, not bound beyond the crew/machine budget. This is source-verified; a seeded overload was not run.
