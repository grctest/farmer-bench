# Stage 2 - Harvest capacity

## What works (source-verified)

- `harvestCapacity({honeyKg, bookedExtractionKg, bookedStorageKg})` returns the harvestable kg as the minimum of honey, extraction capacity and storage capacity, with binding flags and defaults (`DEFAULT_EXTRACTION_CAPACITY_KG`, `DEFAULT_STORAGE_CAPACITY_KG`).
- `HONEY_EXTRACTION_KG_PER_WORKER_DAY` is 200 kg; `extractionLabour` charges worker hours and `apiaryExtractionLabour` prices them from real wages or the owner rate.
- `harvestApiaryHoney` enforces evening phase, colony exclusion and one harvest per day, and consumes capacity.

## Gaps for an agent

- The capacity read is returned on the harvest attempt rather than as a standing "kg left today" readout; a storage-blocked harvest is reported after the fact (Low).
- Extraction labour is a single rate; no overtime or crew assignment is modelled (Low).

## Verdict

**Functional**: extraction capacity is real and gates what reaches storage.
