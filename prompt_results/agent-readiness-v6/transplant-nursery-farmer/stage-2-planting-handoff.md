# Stage 2 — Planting hand-off

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `plant_transplants` one registry entry (`crop-animal-expansion.ts:770`) (source-verified) |
| Reachable | Pass | Needs a real batch on the named field and a catalog crop (source-verified) |
| Executed | Pass | Handler creates a planting work order via `createPlantingWorkOrder` then consumes the batch (source-verified) |
| Effective | Pass | Work order must be `active`/`reserved` else `PLANTING_NOT_BOUND`; batch cells become `seedUnits`, and the batch is consumed after binding (source-verified) |
| Observable/recoverable | Pass | `workOrderId`/`workOrderStatus` returned; failures return original state, so no seed is charged on a rolled-back hand-off (source-verified) |
| Settled/durable | Pass | `field.transplantBonusPct` consumed by `crop-completion.ts:1110` at planting settlement and bounded by invariant (source-verified) |
| Repeatable/economical | Pass | A second batch can be raised and planted; each work order is bound or queued by the shared planting gate (source-verified) |

## Trace

`plant_transplants` (`crop-animal-expansion.ts:775-823`) resolves the batch, calls `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts:494`) with `cropId: batch.cropId` and `seedUnits: batch.cells`, checks the returned work-order status is `active`/`reserved`, then calls `useTransplantBatch` (`transplants.ts:190`). If the work order is not bound, it returns `PLANTING_NOT_BOUND` and no batch is consumed. `useTransplantBatch` rejects `TRANSPLANT_NOT_READY`, `TRANSPLANT_EXPIRED`, `FIELD_OCCUPIED`, so the hand-off does not silently substitute a direct-seeded crop: it cannot proceed without the batch. `crop-completion.ts:913` reads `field.establishmentBonusPct ?? field.transplantBonusPct` as `priorBonusPct` for the establishment factor; `:1110` clears the spent bonus. No runtime probe was run.
