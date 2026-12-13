# Findings and fixes - transplant-nursery-farmer

All findings are **source-verified** against current source (no runtime probe
authorized).

## Summary

Critical 0 - High 0 - Medium 0 - Low 1

| ID | Rank | Title |
|---|---|---|
| F102-02 | Low | A zero-health batch can still be planted into a fully paid work order |

## F102-02 (Low): a zero-health batch can still be planted into a fully paid work order

- **Evidence:** source-verified. `src/farmbench/engine/transplants.ts#useTransplantBatch`
  rejects not-ready, expired, occupied-field and unknown batches but never checks
  `batch.healthPct > 0`. It banks `transplantHealthPct: effectiveHealthFactor * 100`
  (0 when health is 0), and `src/farmbench/engine/crop-completion.ts:920-935`
  multiplies stand population by that factor, so the planted crop has a zero
  population factor while the planting work order, machinery, labour and inputs are
  fully consumed. `transplantAlerts` already marks health < 60 as high severity.
- **Where:** `transplants.ts#useTransplantBatch`; `registry-work-order-planting.ts`
  `createPlantingWorkOrder` call in `plant_transplants`.
- **Why:** the agent gets a valid-looking success and a doomed crop instead of a
  refusal with a recovery path; the batch is consumed and cannot be retried.
- **Fix:** in `useTransplantBatch` (or before creating the work order), reject
  `healthPct <= 0` with `TRANSPLANT_UNVIABLE` and `enablingTool: raise_transplants`;
  optionally warn below a published viability threshold instead of consuming.
- **Positive regression:** planting a batch with `healthPct: 0` returns
  `TRANSPLANT_UNVIABLE`, creates no work order and leaves the batch intact.
- **Negative regression:** a batch with `healthPct: 100` plants normally, and a
  `healthPct: 50` batch plants with the expected halved population factor.

## Prior finding re-checked (resolved)

- **F102-01 resolved in current source:** `TransplantBatchState` has `healthPct`,
  `advanceTransplantNight` updates it from nursery disease pressure,
  `useTransplantBatch` banks `transplantHealthPct`, and crop completion multiplies
  stand population by it (`crop-completion.ts:920-935`) with a separate frost
  stand-failure risk (`water-rights.ts:1293`). The prompt note's "no health field"
  and "only scales a bonus" are stale.
- Planting hand-off is live through `createPlantingWorkOrder`; `replantRecommended`
  counts as a failed stand; `TRANSPLANT_CROPS` includes flower crops.
