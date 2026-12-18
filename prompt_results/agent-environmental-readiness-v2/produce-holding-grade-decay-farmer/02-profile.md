# Stage 2 — Profile

**Question:** does `produceHoldingProfileForCrop` select the right decay curve from the catalog
rather than a caller label?

**Answer:** yes. The profile is a pure catalog lookup keyed by crop id **and** `handling_class ===
'produce'`, and both the tool layer and the Night decay layer derive the crop id from persisted lot
state, not from a caller-supplied label.

## What works (source-verified)

- `produceHoldingProfileForCrop(cropId)` (`src/farmbench/engine/crop-quality.ts:717-725`) finds a
  row in `src/farmbench/catalog/data/grain-handling.json` where `crop_id === cropId` and
  `handling_class === 'produce'`. It returns the published `short_term_holding_hours`,
  `safe_storage_temperature_c` and `safe_storage_relative_humidity_pct` fields typed by
  `ProduceHoldingProfile` (`crop-quality.ts:695-714`).
- The catalog publishes one such row today: `pumpkin` (`grain-handling.json:247-268`,
  168–336 h window, 10–13 °C and 70–75 % RH, with a `Below 10 C there is chilling-injury risk`
  handling note). Pumpkin is also the only perishable fruit/vegetable crop in the crop catalog, so
  the path is narrow but complete for the shipped catalog. Orchard `FRUIT` lots are explicitly
  `instant-sale` by design (`lat.md/crops.md#Orchard and perennial husbandry`), not holding lots.
- `produceHoldingDays(cropId)` (`crop-quality.ts:733-737`) derives the storage-desk window from
  `short_term_holding_hours.max`, and `produceHoldingWindowStatus` (`crop-quality.ts:740-767`)
  reads `quality.cropId ?? lot.productId` from the persisted lot. The Night pass likewise calls
  `produceHoldingProfileForCrop(quality.cropId ?? lot.productId)` (`crop-quality.ts:1410-1413`).
- `hold_produce` (`src/farmbench/tools/registry/storage.ts:3143-3150`) looks up the profile by
  `lot.productId` and refuses an unknown crop with `NON_PRODUCE_CROP`; caller price/grade arguments
  are not read. Its response echoes the catalog bands (`storage.ts:3213-3215`) and labels the basis
  `catalog produce holding profile; conditions recorded, not caller-priced` (`storage.ts:3218-3219`).
- `harvestQualityOverlay` (`crop-quality.ts:1102-1159`) gates the produce branch on this same
  profile lookup, so an unprofiled crop never acquires a produce holding record at harvest.

## Gaps

- **Silence is immunity:** `advanceStoredCropQuality` returns the lot unchanged when the profile is
  absent (`crop-quality.ts:1414`). A future perishable lot without a `produce` catalog row would
  never decay, and `hold_produce` could not be used on it. No harvest-time refusal or labelled
  fallback exists.
- The Night pass reads the process catalog directly; a catalog edit changes decay for a replay of a
  stored run unless the repo's catalog-hash replay guard catches it. This is the intended single
  authority, not a caller override.

## Fix

- `src/farmbench/engine/crop-completion.ts` / `src/farmbench/engine/crop-completion-harvest.ts`:
  refuse to mint a lot with `handlingClass: 'produce'` when
  `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` returns `undefined`, or stamp
  a `provisional`/`UNPUBLISHED_HOLDING_WINDOW` style labelled profile plus an alert so decay is
  never silently skipped.

## Intent cited

`lat.md/crops.md#Crop quality and rotation memory` (crop-specific quality models),
`lat.md/crops.md#Yield and harvest#Harvest grading and settlement` (`harvestQualityOverlay` stamps
the lot), `lat.md/enterprise-economics.md#Chains and sale paths` (engine-owned grade authority),
`lat.md/tool-catalog.md:82` (catalog-backed storage tools).

## Evidence

**source-verified**; no runtime probe.
