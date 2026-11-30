# Stage 2 — Harvest capacity (honey-humidity-storage farmer)

**Purpose.** Is extraction capacity real (`harvestCapacity`, `HONEY_EXTRACTION_KG_PER_WORKER_DAY`)?

## What works

`harvestApiaryHoney` (`tools/livestock/registry-apiary-harvest.ts:62-403`) requires evening phase, checks active pollination rentals and withdrawal holds (`:68-104`), then calls `harvestCapacity` with booked extraction/storage ceilings from apiary seams (`:125-176`). `harvestCapacity` (`apiary-quality.ts:817-849`) returns `harvestableKg = min(honeyKg, extractionCapacityKg, storageCapacityKg)` plus `extractionBinding`/`storageBinding` flags, default 200 kg line and 500 kg store (`apiary-quality.ts:12-18`). `extractionLabour` (`:178-200`) charges `ceil(honeyKg/200*8+0.5)` worker-hours; `manageApiaryUpkeep` (`registry-apiary-upkeep.ts:323-437`) raises ceilings with `extra_extraction_kg`/`extra_storage_kg`. Capacity binding is published in the harvest result (`registry-apiary-harvest.ts:367-403`). `source-verified`; `lat.md/enterprise-economics.md#Apiary quality`.

## What is broken / missing

No open finding. Capacity genuinely gates honey put into storage rather than being notice-only.

## How to fix

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: `harvestCapacity` + extraction labour real. Works. Governing symbols re-verified in `src/`: `colonyWaterHaulCostCents`, `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`. Leading caveat: [Medium] the food-safety read still uses stale moisture/purity field names and storage broadcasts one climate to all colonies.
