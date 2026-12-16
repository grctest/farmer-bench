# Stage 3 - Planting execution

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `plant_field`, `activate_work_order` registered |
| Reachable | Pass - seed delivered, machine/operator |
| Executed | Pass (source) - proposal/queued/active path with activation |
| Effective | Pass (source) - seed consumed once on bind; stand opens |
| Observable/recoverable | Pass - activation hint; `order_input` recovery |
| Settled/durable | Pass (source) - seed expense once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Planting order validates variety and seed units | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | SV |
| Chargeable plant work activates immediately when runnable | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | SV |
| Activation re-derives capacity and checks implement capability | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | SV |
| Seed posts once when a queued order first binds | `src/farmbench/engine/scheduler/index.ts#runScheduler` | SV |
| Completion opens the stand | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | SV |
| A queued order does not double-consume seed | `runScheduler` seed match (per-order consumption) | SV |

## Trace

- Tools: `plant_field`, `activate_work_order`.
- Availability: seed inventory, free machine/operator, field without stand.
- Handler mutation: order created with `effectData` settlement terms; on completion stand created.
- Scheduler/Night: dispatch and completion.
- Persisted state: work order status, seed lot consumption, stand.
- Observation: `workOrderId`/status/enabling tool annotation.
- Ledger/NAV: seed expense once.
- Rejection/recovery: shortage leaves order queued with `order_input`.

## Notes

The distinction between bound and queued seed consumption is enforced by the scheduler pass, not by the tool.
