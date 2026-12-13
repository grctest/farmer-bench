# Stage 5 - Task assignment, review and delegation

Stage verdict: **Fully functional** technically.

Work orders bind a machine plus a qualified operator, the qualification predicate is re-checked every tick, reliability is persisted, delegation follows the owner-led org tree, and a rejected order consumes no fuel, engine hours or crop work.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Chore specs | [[src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS]] (59-150) - `harvest_support`/`ditch_mowing` map to machine_operator (463-465). |
| Work-order binding | `createOperationWorkOrder` + `activateOperationWorkOrder` (registry-work-orders.ts:386-520; registry-work-order-activation.ts:130-700). |
| Re-check at execution | Scheduler pauses an order whose bound operator is no longer qualified (scheduler/index.ts:932-957). |
| Reliability | [[src/farmbench/engine/task-assignments.ts#reliabilityScoreFor]] (419-431); `rollWorkerReliabilityNight`. |
| Delegation | [[src/farmbench/engine/delegation.ts#ORG_OWNER_ID]] root (delegation.ts:40-70); `delegate_work_order` (276-330); foremen may not hand off spray/harvest (541-552). |
| Rollback | Rejected activation returns before fuel/wear posting (machinery-system.ts:400-430 runs only for operating orders; scheduler posts fuel after dispatch). |

## Findings

None.
