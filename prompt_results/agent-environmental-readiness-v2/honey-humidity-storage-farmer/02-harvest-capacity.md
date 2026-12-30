# 02 — Harvest capacity

## Scope

`manage_bees action:harvest`, `manage_bees action:extraction|extraction_plan`, `harvestCapacity`, `harvestCapacityPreview`, `HONEY_EXTRACTION_KG_PER_WORKER_DAY`. Is extraction capacity real, or a cosmetic quote?

## What is exposed today

- `harvestCapacity` ([apiary-quality.ts:1032](../../../src/farmbench/engine/apiary-quality.ts)) returns `extractionCapacityKg`, `storageCapacityKg`, `extractionBinding`, `storageBinding`, `harvestableKg = min(honeyKg, extraction, storage)`.
- `harvestCapacityPreview` ([apiary-harvest-capacity.ts](../../../src/farmbench/engine/apiary-harvest-capacity.ts)) is the shared read for both the harvest ticket and the extraction quote. Booked seam capacity adds to the farm default (`DEFAULT_EXTRACTION_CAPACITY_KG = 200`, `DEFAULT_STORAGE_CAPACITY_KG = 500`, [apiary-quality.ts:20](../../../src/farmbench/engine/apiary-quality.ts)); one farm default is shared by all unbooked honey-bearing colonies.
- `manage_bees action:extraction|extraction_plan` ([registry-livestock-bees-actions.ts:1457](../../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts)) is advisory: `advisoryOnly: true`, `mintsLot: false`, returns quoted kg, labour hours/cost and the same capacity gates.
- `manage_bees action:harvest` ([registry-apiary-harvest.ts:64](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)) enforces: evening phase only; one harvest per apiary day across all colonies ([registry-apiary-harvest.ts:76](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)); withdrawal block; then `quantityLb = floor(min(honeyKg, extraction, storage) * 2.2046)`; a zero capacity returns `CAPACITY_EXCEEDED`; partial harvests succeed and report `unharvestedKg` and `capacityBound`.
- `HONEY_EXTRACTION_KG_PER_WORKER_DAY = 200` ([apiary-quality.ts:17](../../../src/farmbench/engine/apiary-quality.ts)) drives `extractionLabour`'s worker-hours: `ceil(honeyKg / 200 * 8 + 0.5)`.

## What works

- Capacity is genuinely binding. A zero extraction or storage capacity returns `CAPACITY_EXCEEDED`; a honey pile above either ceiling is truncated to `harvestableKg` and the remainder stays in the supers. The extraction quote and the harvest ticket use the same `harvestCapacityPreview`, so a quote cannot promise more honey than the harvest can take.
- Same-day retries are refused (`CAPACITY_EXCEEDED` with `nextAvailableDay`), so a quote loop cannot mint multiple lots in one day.
- The runtime probe at seed 1 with 30 kg honey returned `extractionCapacityKg: 200`, `storageCapacityKg: 500`, `quotedKg: 29.93`, `workerHours: 2`, `costCents: 4336` and `advisoryOnly: true`; the harvest then succeeded with a 66 lb lot.
- Harvest refuses caller price and quality arguments (`ignoredArgs`), and labour cost is state-derived (`apiaryExtractionLabour`, worker roster or loaded owner rate).

## What is broken or missing for an agent

1. **Workforce is not an extraction gate.** The capacity ceiling is a fixed 200 kg farm default regardless of how many eligible workers are present. `apiaryExtractionLabour` always sets `crewSize = 1` ([apiary-quality.ts:274](../../../src/farmbench/engine/apiary-quality.ts)) and only picks an average wage; it never blocks when no worker is available. The owner is implicitly assumed to work for free time-wise. The persona's "extracts honey within labor capacity" is therefore only a cash cost, not a throughput limit.
2. **No chore-availability gate on harvest.** `manageBeesCleanStorage` calls `beeChoreBlocked` ([registry-livestock-bees-actions.ts:1520](../../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts)), but `harvestApiaryHoney` never does. A rested/unavailable owner cannot block a harvest.
3. **Unbooked multi-colony capacity shares one default.** `harvestCapacityPreview` adds the 200/500 kg default once when any unbooked colony exists, so adding a second unbooked hive does not increase the line or store. An agent can book `extra_extraction_kg`/`extra_storage_kg` via `stand_upkeep`, so this is a known ceiling rather than a dead end, but the default is not documented on the harvest read.
4. **`extraction` quota is not tied to storage loss.** The quote shows capacity and labour but not the projected `apiaryStorageQuality` grade the lot will receive; an agent cannot compare "harvest now at grade C" versus "wait" in one call.

## Fixes

- Make extraction capacity a function of available apiary labour: e.g. in `harvestCapacityPreview`, add `DEFAULT_EXTRACTION_CAPACITY_KG` only to the extent a worker is available, or scale `extractionCapacityKg` by `beeChoreWorkerAvailable`/available-hours and surface `labourBound` in the gate. Keep `HONEY_EXTRACTION_KG_PER_WORKER_DAY` as the per-worker throughput.
- In `harvestApiaryHoney`, call `beeChoreBlocked(state, 'harvest', colonyId)` before consuming the day slot (matching clean_storage).
- Publish `projectedGrade`/`storageLossPct` on the extraction quote from `apiaryStorageQuality` so the trade-off is visible in one call.

## Evidence

- `source-verified`: `harvestCapacity`, `harvestCapacityPreview`, `extractionLabour`, `harvestApiaryHoney`, `manageBeesExtraction` and their call sites.
- `runtime-probed` (seed 1): extraction quote and harvest capacity agree; a 30 kg hive quoted 29.93 kg against 200 kg extraction / 500 kg storage.
- Not verified: a multi-colony capacity-bound harvest in a full model-driven session.

