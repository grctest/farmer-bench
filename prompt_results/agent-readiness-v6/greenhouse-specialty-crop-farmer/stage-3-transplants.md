# Stage 3 — Transplants

**Question:** Do `raise_transplants`/`plant_transplants` produce compatible, dated batches that are consumed once with a capped establishment bonus through normal planting settlement?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `raiseTransplants` / `useTransplantBatch` exported and tool-backed | `src/farmbench/engine/transplants.ts#raiseTransplants`, `#useTransplantBatch`; `cropAnimalExpansionToolEntries` lines 747,812 | source-verified | Pass |
| Planting work-order builder is the live consumer | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` imports `useTransplantBatch` | source-verified | Pass |
| Completion handler persists the stand | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` line 2633 | source-verified | Pass |
| Seed-lot establishment factor and variety trait resolution exist | `crop-completion.ts#seedLotEstablishmentFactor` line 269, `#resolveVarietyTraits` line 369 | source-verified | Pass |
| Batch ids/cells/expiry validation | `engine/transplants.ts` validation in `raiseTransplants`/`useTransplantBatch` | source-verified | Pass |

## Trace

- **Public tools/actions:** `raise_transplants`, `plant_transplants`, `plant_field` (normal work-order path).
- **Handler:** `raise_transplants` creates a batch with crop compatibility, cell count, cost and expiry; `plant_transplants` or `plant_field` with a batch id calls `useTransplantBatch` before the work order is created.
- **Engine mutation:** batch record with remaining cells, one-time consumption on activation/completion, establishment bonus applied to the crop stand.
- **Night caller:** `applyCropWorkOrderCompletion` via `runScheduler` when the order completes.
- **Observation:** transplant alerts with `enablingTool: plant_transplants`; batch rows with cells and expiry day.
- **Ledger/NAV:** raising cost posts at creation; stand value in NAV at completion.

## What works

Transplant raising is not a dead helper: `useTransplantBatch` is imported by the normal planting work-order builder, and a ready batch's capped bonus flows through `applyCropWorkOrderCompletion` into the stand. Batches are dated and cell-bounded, so an agent cannot reuse a spent batch.

## What is broken or missing

The helper `useTransplantBatch` is not a registered tool (the prompt explicitly warns not to assume it plants the crop). An agent that calls it directly finds nothing; the only public paths are `plant_transplants`/`plant_field`. Batch expiry is not projected in `get_field_status`, so a stale batch can be chosen and silently rejected at order creation.

## Fix

Publish `expiryDay`, `cellsRemaining` and `compatibleCrops` in `get_field_status`/transplant alerts, and include `enablingTool: 'plant_transplants'` in expiry rejection data.

## Regression scenarios

- **Positive:** raise a compatible batch, plant via `plant_field` with batch id, complete the order → batch consumed once and stand has the establishment bonus.
- **Negative:** reuse the same batch id → `BATCH_EXHAUSTED` with no second stand or charge.
