# Stage 3 - Arbitration

The scheduler ranks work orders deterministically across enterprises and queues the losers with an actionable resume path.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | Ranking in `src/farmbench/engine/scheduler/work-orders.ts:1456-1508,1643-1711`. |
| Reachable | pass | Every work order carries `priority` and `enterpriseId` (`work-orders.ts:471,608`). |
| Executed | pass | Orders are bucketed by priority descending, then round-robined by enterprise (`work-orders.ts:1473-1508`). |
| Effective | pass | Starvation rule: a queued order waited `STARVATION_WAIT_TICKS` outranks a continuously-fed higher-priority class (`work-orders.ts:1643-1666`). |
| Observable | pass | Paused states `paused_weather` / `paused_operator` / `paused_zone_blocked` and resume ranking (priority, age, id) are explicit (`work-orders.ts:554-563`; carry-over). |
| Settled | pass | `resumeWorkOrder` validates state transitions (`work-orders.ts:806-819`). |
| Repeatable | pass | Deterministic ordering by priority, then enterprise round-robin, then age/id. |

## Full trace

- Public tool / action: `create_work_order` / `get_action_capacity` / resume tools.
- Handler: scheduler `rankWorkOrders`-style functions in `work-orders.ts`.
- Engine mutation: order status transitions active/reserved/paused.
- Scheduler / Night caller: `dailyLaborCycle` Night chain and dispatch.
- Persisted state / invariants: `priority`, `enterpriseId`, `resumeConditions`, status.
- Observation / alert: order list views.
- Ledger / NAV: none directly.
- Source symbol: `src/farmbench/engine/scheduler/work-orders.ts` (ranking at lines 1456-1508, starvation at 1643-1666).
- Evidence class: source-verified for the ranking/starvation logic; the full dispatch loop was not read end to end.

## Notes

- `enterpriseId` defaults to `fieldId` when not supplied (`work-orders.ts:608`). Two distinct enterprises operating the same field would share one round-robin queue key; tracked as F105-L1.
