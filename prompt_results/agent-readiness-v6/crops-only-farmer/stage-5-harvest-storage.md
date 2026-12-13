# Stage 5 - Harvest and storage

Question: does `harvest_field` flow through grade/moisture/dockage into integer lots, storage with caps and drying, Night quality changes and optional harvest logistics, all with rollback on rejection?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Harvest completion | engine | `applyCropWorkOrderCompletion` | `src/farmbench/engine/crop-completion.ts`; `scheduler/index.ts:10` |
| Harvest settlement | engine | `crop-completion-harvest.ts` | `src/farmbench/engine/crop-completion-harvest.ts:1-1700` |
| Lot minting | engine | `harvestToInventory` | `src/farmbench/engine/harvest.ts`; `crop-completion-harvest.ts:1295` |
| Moisture | engine | `estimateFieldHarvestMoisturePct` | `src/farmbench/engine/harvest-moisture.ts:300` |
| Drying estimate | engine | `estimateDrying` | `src/farmbench/engine/drying.ts:805` |
| Drying air ceiling | engine | `MAX_DRYING_AIR_TEMP_C = 60`, dry bean 35 | `drying.ts:1895-1965` |
| Bin capacity | engine | `storageCapacityAvailable` | `src/farmbench/engine/crop-completion-harvest.ts:450-490` |
| BIN_FULL | harvest | order queued, stand intact, notice with enabling tools | `crop-completion-harvest.ts:449-500` |
| Store grain | `store_grain` | structure assignment, capacity, handling profile | `src/farmbench/tools/registry/storage.ts:2402-2500` |
| Root store | `store_root_crop` | storage registry | `storage.ts:2793` |
| Manage storage | `manage_storage` | dry_batch/aerate/move/prep_bin | `storage.ts:2340-2400` |
| Harvest logistics | `manage_harvest` | harvest-logistics registry | `src/farmbench/tools/registry/harvest-logistics.ts:26` |
| Test weight | engine | `publishedTestWeightBandForCrop` | `src/farmbench/engine/crop-quality.ts:2616-2690` |

## What works

- Harvest is guarded before any state change: a full bin returns the order to the queue with the stand, ledger and inventory untouched, and the notice names `sell_grain`/`build_structure`.
- Grain lots are minted with integer quantities from the harvested yield; oilseed lots convert pounds to bushels on the catalog test weight so insurance and elevator math share one basis (`crop-completion-harvest.ts:1565-1580`).
- Drying has a calibrated air-temperature ceiling with a heat-damage share above it, and dry beans get a lower ceiling; storage assigns lots to bushel-capacity structures with handling-profile validation.
- Night storage aging, wet-holding clocks and spoilage run in the market system.

## What is broken or missing

- **Harvest proceeds with no bushel structure at all** (`bushelStructures.length > 0` is part of the BIN_FULL condition): a farm with no bins harvests into unassigned inventory. That may be deliberate, but it bypasses the storage-capacity gate the stage claims.
- **Harvest moisture, dockage and drying were read at their helpers**, not proven at settlement for each crop.
- **`manage_harvest` and root-crop storage were only checked as registered.**

## Verdict for this stage

Partially functional: the critical bin-full rollback and lot integrity are real; the no-bin path and settlement details need a probe.

## Fixes

1. Require at least one bushel structure for grain harvest (or an explicit overflow lot policy) instead of skipping the capacity check.
2. Add a settlement test per crop for moisture/dockage/drying.

## Regression scenarios

- Positive: harvest mints one lot with integer quantity and the expected moisture grade; drying lowers moisture and posts its cost.
- Negative: with every bin full the order is queued and no lot, cash or stand change occurs.
