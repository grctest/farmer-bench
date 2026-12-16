# Stage 4 - Planting settlement (binding, seed charge, stand creation)

Verdict: **Partially functional** - zoned planting trusts caller `seedSkuId`. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `plant_field {machine_id, operator}`, `maybeActivateCropWorkOrder`, `bindRunnableCropWorkOrder`, `activateOperationWorkOrder` registered. |
| Reachable | pass | Auto-binding fills capacity; a queue fallback exists. |
| Executed | pass | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` creates the stand and debits seed only for a bound order. |
| Effective | **partial** | On the zoned path, `registry-work-order-planting.ts:2044-2096` reads caller `seedSkuId` and passes it to `seedSkuGateMet(zoneProgrammeId, seedSkuId)`, then persists it as lot identity (also `crop-zones.ts:558-560`) instead of deriving it from the seed lot actually consumed. A caller can therefore satisfy the signed-programme gate with a SKU that was not planted. |
| Observable / recoverable | pass | Queue/active status is returned; rejection leaves inventory intact. |
| Settled / durable | pass | Seed debit is once-keyed by order id. |
| Repeatable / economical | pass | Multiple plantings.

## Trace

- Tools: `plant_field` and activation tools.
- Engine: `applyCropWorkOrderCompletion`, `createCropStand`, `seedSkuGateMet`.
- Handler: `createPlantingWorkOrder`, `bindRunnableCropWorkOrder`.
- Persisted state: work order, stand, zone assignment.
- Observation/alert: order status.
- Ledger/NAV: seed inventory debit.
- Exact symbols as above.

## Notes

F-SP-01 in findings-and-fixes.md (High).
