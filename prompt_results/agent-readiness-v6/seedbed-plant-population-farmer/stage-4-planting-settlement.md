# Stage 4: Planting settlement

## Verdict

**Partially functional.** Binding and queueing are live; seed is charged only on a bound order and stand creation consumes inventory/cash once.

## Public surface and trace

- **Public tool / action:** plant_field with machine_id/machineId and operator/operatorId/operator_id; activate_work_order; start_work_order
- **Exact schema / aliases:** machine/operator aliases; trafficOverride boolean; zone fanout effect fields.
- **Registration & availability predicate:** fieldWorkToolEntries, schedulerToolEntries.
- **Handler:** createPlantingWorkOrder; maybeActivateCropWorkOrder; bindRunnableCropWorkOrder; activateOperationWorkOrder.
- **Engine mutation:** applyCropWorkOrderCompletion -> createCropStand (phenology.ts:352); inventory debit.
- **Scheduler / Night caller:** runScheduler (scheduler/index.ts) processes active orders.
- **Persisted state & invariants:** stands, workOrders status, ledger.
- **Observation / alert:** Order status and block reasons.
- **Ledger / NAV settlement:** postLedgerEntry once at completion.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Multiple work-order tools (source-verified). |
| Reachable | Machine+operator or queue (source-verified). |
| Executed | Binding/activation live (source-verified). |
| Effective | Stand created once (source-verified). |
| Observable | Status disclosed (source-verified). |
| Settled | Debit once (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| createCropStand live caller | source-verified | crop-completion.ts:1012 |
| traffic refusal and override before booking | source-verified | registry-work-order-planting.ts:665, :1362 |
| Scheduler traffic override and pause | source-verified | scheduler/index.ts:827, :1072, :1432 |

## Notes

No additional stage-specific notes.
