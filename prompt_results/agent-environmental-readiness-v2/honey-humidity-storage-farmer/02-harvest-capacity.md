# Stage 2 - Harvest capacity

## What works (source-verified)

- `harvestCapacity` (`apiary-quality.ts`, 965-997) returns the harvestable kg
  as the minimum of honey, extraction capacity and storage capacity, with
  binding flags, defaults (`DEFAULT_EXTRACTION_CAPACITY_KG` 200,
  `DEFAULT_STORAGE_CAPACITY_KG` 500) and a note.
- `harvestApiaryHoney` (`registry-apiary-harvest.ts`) enforces the evening phase
  (68-74), one harvest per apiary day (75-92), excludes colonies rented for
  pollination (93-100), refuses harvest during a honey withdrawal (101-123),
  applies the capacity gate (138-193), prices labour from the worker roster or
  owner rate (218-222), stamps the lot hold (290-296) and mints the lot
  (377-390).
- Capacity is real and per-harvest: booked `extractionCapacityKg` /
  `storageCapacityKg` come from apiary seams, and unbooked colonies share one
  farm default (143-178).
- `manage_bees action=extraction` is correctly labelled `advisoryOnly: true`,
  `mintsLot: false` with `enablingTool: manage_bees action=harvest`
  (`registry-livestock-bees-actions.ts`, 1435-1473).

## Gaps for an agent

- Extraction capacity is not worker-scaled: `HONEY_EXTRACTION_KG_PER_WORKER_DAY`
  only divides labour cost; `DEFAULT_EXTRACTION_CAPACITY_KG` is an independent
  constant and `crewSize` is hardcoded to 1 (N6).
- Harvest is all-or-nothing across colonies and produces one worst-grade lot;
  there is no way to harvest a clean colony alone (N9).
- The harvested lot has no origin lineage, so the sale outlet refuses it
  (N2, Critical) - capacity is real but its output is unsaleable.
- Extraction labour computes 9 worker-hours for exactly 200 kg (N19).
- The capacity readout only appears on the harvest attempt; the extraction
  quote does not include `harvestCapacity` (Low, carried).

## Verdict

**Functional as a capacity gate, blocked downstream**: extraction/storage capacity
really limits what reaches storage, but the lot it creates cannot be sold and the
worker-day constant does not gate capacity.
