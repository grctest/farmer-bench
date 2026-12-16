# Stage 4 - Planting

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `plant_field {field_id, crop, seed_units, variety?, seedLotId?}` registered once (phase `*`; mutation blocked during non-interactive Night). |
| Reachable | pass | Requires seed inventory, a runnable machine/operator or a queue path, and soil conditions. |
| Executed | pass | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` validates required alternatives; `maybeActivateCropWorkOrder` and `bindRunnableCropWorkOrder` auto-bind capacity with a queue fallback (resolved VS-02); `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` creates the stand.
| Effective | pass | Seed is charged only when an order binds; variety identity persists on the stand and class-scaled yield potential applies.
| Observable / recoverable | pass | Queue status and blocked reasons are returned; a rejected planting leaves inventory intact.
| Settled / durable | pass | Seed debit and stand creation are once-keyed by order id.
| Repeatable / economical | pass | Multiple plantings per season.

## Trace

- Tools: `plant_field`, work-order activation.
- Engine: `createPlantingWorkOrder`, `applyCropWorkOrderCompletion`, `createCropStand`.
- Persisted state: work order, stand.
- Observation/alert: order status.
- Ledger/NAV: seed inventory debit, growing-crop value.
- Exact symbols as above.

## Notes

No defect found in this stage (the caller `seedSkuId` trust issue is audited under prompt 57, F-SP-01).
