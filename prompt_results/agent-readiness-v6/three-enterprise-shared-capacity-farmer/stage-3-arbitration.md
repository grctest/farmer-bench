# Stage 3 - Arbitration

Goal: the scheduler ranks work orders deterministically across enterprises and queues losers with an actionable resume path.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | work-order lifecycle tools; `get_work_orders` | committed-artifact |
| Reachable | pass | orders from any enterprise enter one queue | committed-artifact |
| Executed | pass | `sortWorkOrders` fixes deterministic priority; `selectNextQueuedOrder`; `preemptForHigherPriority` | committed-artifact |
| Effective | pass | one `machineCapabilityVerdict` gate applies to active dispatch and weather-paused resume | committed-artifact |
| Observable / recoverable | pass | paused/overdue orders carry `pausedReason` and a resume decision with enabling tools | committed-artifact |
| Settled / durable | pass | operator-held orders release on pause; stale orders cancel with parity kind | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders`, `#selectNextQueuedOrder`, `#preemptForHigherPriority`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`.

## Findings

None.
