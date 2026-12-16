# Stage 3 - Work orders

Goal: plant/spray/fertilise/lime/irrigate/harvest create proposals; proposal -> activation or queue -> `runScheduler` -> completion; start/pause/resume/cancel; coverage masks; qualified machine/operator binding; actionable recovery.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `fieldWorkToolEntries` (orders 11-24.9), `schedulerToolEntries` lifecycle verbs (activate 12, pause 13, cancel 14, resume 45) | committed-artifact |
| Reachable | pass | work-order tools need fields, machinery, crew and cash; `maybeActivateCropWorkOrder` leaves a proposal with `activate_work_order` when resources cannot bind | committed-artifact |
| Executed | pass | `runScheduler` dispatches queued orders; `advanceWorkOrder`/`completeWorkOrder` own progress; `allocateWorkOrderId` uses a persisted high-water sequence | committed-artifact |
| Effective | pass | `activateOperationWorkOrder` re-derives capacity and checks machine/implement capability from state | committed-artifact |
| Observable / recoverable | pass | `withActivationView` stamps `workOrderId`, `workOrderStatus`, `enablingTool`; paused/overdue orders get carry-over decisions and auto-cancel with sunk-cost booking | committed-artifact |
| Settled / durable | pass | seed expense posts once when a queued order first binds; fuel and wear post on the scheduler pass | committed-artifact |

## Trace

- Tools: `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, `harvest_field`, `start/pause/resume/cancel/activate_work_order`.
- Owner symbols: `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, `#advanceWorkOrder`, `#completeWorkOrder`, `#isOrderCoverageComplete`; `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.
- Night caller: `createSchedulerSystem` in the tick.
- Persisted state: `state.workOrders`, coverage runs/dirty chunks, effect data.
- Invariants: `assertCoverageInvariants`; zone commits idempotent.
- Observation: proposed orders surface as alerts naming `activate_work_order`.
- Ledger/NAV: seed, fuel, wear, labour.

## Findings

None confirmed in source.
