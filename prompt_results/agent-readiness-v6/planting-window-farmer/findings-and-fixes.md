# Findings and fixes

Counts: Critical 0, High 0 open, Medium 0 open, Low 1.

## F28-A - Low - `get_replant_advice` lets a caller `crop` override the persisted stand crop

- **Evidence (source-verified):** `src/farmbench/tools/registry/observability.ts#getReplantAdvice` (`:2758-2761`) resolves `cropArg = caller crop/cropId/crop_id || stand?.cropId`, then uses `REPLANT_TRIGGERS[cropId]` for the target population while `emergedPlantsPerAcre` comes from the actual stand. Planting day and rain are correctly persisted-only (`:2762-2766`).
- **Impact:** a caller can get a trigger verdict for a crop that is not planted, which is a misleading advisory (read-only; no cash or stand change).
- **Exact fix:** when `stand !== undefined`, ignore a caller `crop` that differs from `stand.cropId` and report it in `ignoredArgs` (keep the caller crop only when no stand exists).
- **Positive regression:** Stand of corn + caller `crop: 'wheat'` -> `cropId` reported as `corn`, `ignoredArgs` includes `crop`, and the trigger uses corn's target.
- **Negative regression:** No stand + caller `crop: 'wheat'` -> the wheat trigger table is used and `emergedPlantsPerAcre` is null.

## Carried-forward items now verified resolved

- **V28-01 (prior High):** `createPlantingWorkOrder` rejects `finalPlantingOverride` with `VALIDATION_ERROR` and never stores it (`src/farmbench/tools/registry-work-order-planting.ts:1277-1288` legacy, `:1759-1773` zoned). Source-verified resolved.
- **V28-02 (prior Medium):** `get_replant_advice` now reads `stand.plantingDay` and `stand.crustRain48hMm` and echoes caller `plantingDay`/`rainMmLast48h` as ignored (`observability.ts:2762-2766`). Source-verified resolved.
