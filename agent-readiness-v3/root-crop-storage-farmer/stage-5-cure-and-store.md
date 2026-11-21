# Stage 5 — Cure and store

## Intended behavior

`lat.md/tool-catalog#Markets and logistics` says `store_root_crop` stores root lots with catalog curing/storability data. `lat.md/crop-operations#Hauling and storage` covers bin preparation, spoilage and `storageCapacityAvailable`; `lat.md/crop-operations#Quality grading` and `lat.md/crops#Crop quality and rotation memory` cover `advanceStoredCropQuality` aging stored quality. Root curing data comes from the catalog root holding profile (`src/farmbench/catalog/data/grain-handling.json`).

## What works now

Seed-1 probes (potato `cwt` lot; sugar-beet `t` lot):

- `store_root_crop {lotId}` returns `OK` with `createdStructure:true`, a `ROOT-STORE-*` structure id, `quantityCwt`, `capacityCwt`, `storability`, `curingDays`, `storageTemperatureC`/`storageHumidityPct`, `handlingNotes` ("Cure wounds at 10–15 C and 95% RH for 10–14 days…") and `deliverySlots`. The tool is registered with a usable schema (`src/farmbench/tools/registry/storage.ts:1283`) and mutates inventory (`storageStructureId` + `storageQuality`, `:1416-1428`) — real state mutation, not a notice.
- **Unit mismatch is fixed** (v2 NEW-1). `store_root_crop` checks `activeStructure.capacityUnit !== lot.unit` and returns `INVALID_ROOT_UNIT` with `enablingTool:'build_root_storage'` (`src/farmbench/tools/registry/storage.ts:1362-1374`); `findOrCreateRootStructure` provisions capacity in the lot's own unit. A real 385 `t` beet lot stored into an auto-created structure with no invariant crash on subsequent ticks.
- Capacity is bounded: `occupiedCwt + lotCwt > capacityCwt` returns `CAPACITY_EXCEEDED` (`:1394-1409`). `build_root_storage` remains available for explicit capacity/unit control.
- **Nightly decay works and regrades** (v2 RC8 grade gap fixed). `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:410-451`) applies safe-integer shrink (`quantity: Math.round(...)`:442, `valueCents`:443), filters zero lots (`:451`) and regrades root lots via `regradedRootGrade` (`src/farmbench/engine/application-constraints.ts:1368`). Probe: potato 122 → 120 cwt / value 106,812¢ over three nights, grade `US No. 2` preserved; beet 385 → 381 `t`. Grain drying is correctly **not** required for root weight units (`sell_spot` reports `dryingFeeStatus:'not_applicable'`; `src/farmbench/engine/drying.ts:227` rejects non-`bu` lots).
- `manage_storage` redirects root profiles to `store_root_crop` (`storage.ts:864`).

## What is broken or missing now

**V3-1 — NEW, Medium: late storage freezes shrink.** `store_root_crop` overwrites `storageQuality.storedDay`/`storedYearIndex` with the current clock day at store time (`src/farmbench/tools/registry/storage.ts:1411-1425`) but leaves the `storageLossPct` that `advanceStoredCropQuality` accrued while the lot sat in inventory since harvest. In a probe where potatoes were harvested day 154 and stored day 250, `storageLossPct` was already ≈0.33 at store; over the next five nights `storageLossPct` stayed 0.33 and quantity stayed 3,708 cwt. Cause: `advanceStoredCropQuality` computes `targetLoss` from `elapsed = currentOrdinal - storedOrdinal` (`crop-quality.ts:426-436`), so after the reset `targetLoss` stays below the retained `previousLoss` for ~95 more days and the `return lot` early-exit at `:436` prevents any further shrink. Physically, storage loss should continue from harvest, not stop at a late store event; economically, late-stored lots get an unintended loss-free holding period.

## Exact fixes

- Minimal: in `store_root_crop` (`src/farmbench/tools/registry/storage.ts:1416-1428`), **do not overwrite** `storedYearIndex`/`storedDay` when the lot already carries them from `harvestQualityOverlay` — just add `storageStructureId`. Shrink then continues from the harvest day across the store event, matching `lat.md/crops#Crop quality and rotation memory`. Keep the explicit fields only for lots lacking a storage record.
- Alternative: if the store event is meant to start a fresh decay clock, reset `storageLossPct:0` at store (`:1421-1425`) *and* first apply the accrued loss to `quantity`/`valueCents` in the same mutation, so the on-paper loss is actually paid. Add a regression: harvest day 154 → store day 250 → three `advance_one_day` calls → assert `quantity` decreases and `storageLossPct` increases.
