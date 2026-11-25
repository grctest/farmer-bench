# Stage 2 — Harvest capacity (honey-humidity-storage)

**Status: working.** Extraction capacity is real and posts labour cost.

## Design intent

`lat.md/enterprise-economics.md#Apiary quality` documents extraction labour and `HONEY_EXTRACTION_KG_PER_WORKER_DAY`; prompt §3.2 asks whether extraction capacity is real.

## What works

- `HONEY_EXTRACTION_KG_PER_WORKER_DAY = 200` and `DEFAULT_EXTRACTION_CAPACITY_KG = 200`, `DEFAULT_STORAGE_CAPACITY_KG = 500` (`src/farmbench/engine/apiary-quality.ts:12,15,18`).
- `harvestCapacity` (`apiary-quality.ts:763-795`) returns `extractionBinding`/`storageBinding`/`harvestableKg`; `extractionLabour` (`:178-200`) returns worker-hours and cost.
- `harvestApiaryHoney` checks funds for labour (`registry-apiary-harvest.ts:150-161`), posts labour to `labor`/`cash` (`:309-310`), and exposes `extractionCapacityKg`, `storageCapacityKg`, `capacityBound`, `unharvestedKg` in the result (`:360-366`).
- `manage_bees action=extraction`/`extraction_plan` is routed (`registry-livestock-bees.ts:75-76`) to `manageBeesExtraction` (`registry-livestock-bees-actions.ts:1207-1286`), which mutates the lot.

## What is broken / missing

- A capacity-bound harvest returns `CAPACITY_EXCEEDED` while still minting the lot (`registry-apiary-harvest.ts:345-350`); the agent must parse `data.capacityBound`.
- `quantityLb` is caller-supplied; there is no tool that automatically extracts the full available honey within capacity.

## How to fix

Make the code `PARTIAL` for capacity-bound harvests and add a `quantityLb: 'max'` option that derives the capped amount from colony honey and booked capacity.
