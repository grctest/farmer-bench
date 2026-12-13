# Stage 2 - Planting hand-off

Does `useTransplantBatch` consume a real batch into `createPlantingWorkOrder`, which
binds resources or queues, without silently substituting direct seed?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `plant_transplants` registered once with a closed schema (`fieldId`/`field_id`, `batchId`/`batch_id` required `batchId`, `frostOverride`/`frost_override`) (`crop-animal-expansion.ts:883`) | source-verified | pass |
| Batch exists | `UNKNOWN_ID` when the batch id is not in `extendedSystems.transplants.batches` | source-verified | pass |
| Real work order | `createPlantingWorkOrder(state, { fieldId, cropId: batch.cropId, frostOverride }, context, { transplantBatch: true, transplantCells, transplantBatchSnapshot })` | source-verified | pass |
| Queue path | a queued order returns `PLANTING_NOT_BOUND` with `workOrderStatus: 'queued'`, `queuedReason` and `enablingTool: get_action_capacity`; the batch is not consumed | source-verified | pass |
| Binding path | only an `active`/`reserved` order proceeds to `useTransplantBatch`; any other status returns `PLANTING_NOT_BOUND` | source-verified | pass |
| No direct-seed substitution | the order is created with the batch crop and `transplantBatch` metadata; a failed `useTransplantBatch` returns the original state (the order is rolled back) | source-verified | pass |
| One-time consumption | `useTransplantBatch` removes the batch id and writes the field markers; a second call returns `UNKNOWN_ID` | source-verified | pass |
| Abandoned planting | `restoreTransplantBatchAfterAbandonedPlanting` is called from `scheduler/index.ts:147,2380` and `carry-over.ts:792`, restoring the batch and clearing one-shot markers | source-verified | pass |
| Zone path | zone planting copies `transplantHealthFactor`/`transplantBonusPct` into the order effect data and clears field markers (`crop-zone-commit.ts:826-846`, `zoneStandPlanterParity`) | source-verified | pass |
| Observable | result reports `workOrderId`, `workOrderStatus`, `seedSource: 'transplant_batch'`, health and establishment factors | source-verified | pass |
| Durable | batch and work order persist across ticks; reservation counts avoid over-raising | source-verified | pass |

## Trace

- Public tool: `plant_transplants batchId fieldId [frostOverride]`.
- Handler: `crop-animal-expansion.ts:883`.
- Engine: `useTransplantBatch` (`transplants.ts:354`),
  `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts`),
  `restoreTransplantBatchAfterAbandonedPlanting` (`transplants.ts:118`).
- Scheduler: work-order activation/queueing; restore on abandonment/carry-over.
- Persisted state: transplant batches, field markers, work-order `effectData`
  snapshot.
- Ledger/NAV: no posting for the hand-off itself.
