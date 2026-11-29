# Findings and fixes — Flower seed and plug SKUs

Ranking: High 2, Medium 2, Low 1.

Every open finding is **source-verified** against current `src/`; none is runtime-probed. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified in this re-run.

## Now-fixed items (dated findings resolved by current source)

### FIXED — Flower seed SKUs and crop ids are present
- **Evidence (SV):** `seed-cut_flowers` (8¢/seed) and `seed-sunflower_flowers` (12¢/seed) exist in `catalog/data/products/seed.json:246,262`; `CROP_IDS`/`FLOWER_CROP_IDS` admit both crops (schemas.ts:59-68). The prompt’s "no flower seed SKUs / no crops" premise is resolved.
- **Classification:** source-verified; no source fix required. Dated packs must be regenerated, not re-graded as open defects.

### FIXED — Flower population bands are present
- **Evidence (SV):** `SEED_POPULATION_BANDS.cut_flowers` (30k–80k) and `.sunflower_flowers` (12k–35k) at seed-populations.ts:168-177, with per-crop `seeds/ac` rates in the crop catalog. The "no population rows" premise is resolved; the stand-consumer portion remains open (F-03).
- **Classification:** source-verified; no source fix required. Dated packs must be regenerated, not re-graded as open defects.

### FIXED — Planting identity prevents cross-crop aliasing
- **Evidence (SV):** `seedProductIdForCrop` derives `seed-<cropId>` (input-market.ts:1264) and the plant tool validates a named lot against that prefix (registry-work-order-planting.ts:905-914). An oilseed `sunflower` lot cannot plant `sunflower_flowers`; no bushel alias was extended to the flower crops.
- **Classification:** source-verified; no source fix required. Dated packs must be regenerated, not re-graded as open defects.

### FIXED — Ordering, deposit, delivery, lot creation and single seed-expense posting are live
- **Evidence (SV):** `placeInputOrder`, `inputDeliveryEtaTick`, `deliverDueInputOrders`, `mintOrderedSeedLot`, `cancelInputOrder`, LTV-unrelated `INPUT_STOCK_CAPS`, `requireSeedInventoryForPlantOrder` and `consumeSeedInventoryForPlantOrder` all have live callers; no money-mint path found in the audited seam.
- **Classification:** source-verified; no source fix required. Dated packs must be regenerated, not re-graded as open defects.

## Open findings

### F-01 — No plug SKU / plug-tray unit [High]

- **Evidence (SV):** `seed.json` has two seed SKUs only; no plug/tray product row exists in `catalog/data/products/*`. The prompt’s plug identity and unit cannot be ordered or planted.
- **Exact fix:** Add distinct `plug-cut_flowers` / `plug-sunflower_flowers` products with a validated tray/cell unit and price, or remove the plug claim from the design docs.
- **Symbol targets:** `catalog/data/products/seed.json; catalog/products.ts#loadProductCatalog; catalog/schemas.ts`
- **Positive regression:** A plug SKU orders, delivers and plants with a plug-specific unit and population.
- **Negative regression:** A plug lot cannot be ordered as seeds/acre or substituted for a seed SKU.

### F-02 — No flower variety rows [High]

- **Evidence (SV):** No `cut_flowers`/`sunflower_flowers` rows exist in `catalog/data/varieties.json` or engine `VARIETIES`, so `varietiesForCrop`/`rankVarieties` return empty for both crops.
- **Exact fix:** Add at least one catalog and one engine variety per flower crop with GDD/maturity offsets.
- **Symbol targets:** `catalog/data/varieties.json; engine/varieties.ts#varietiesForCrop/#rankVarieties`
- **Positive regression:** `rankVarieties` returns ranked, distinct choices for each flower crop.
- **Negative regression:** No silent fallback to a generic seed variety for a flower crop.

### F-03 — Flower population has no persisted stand consumer [Medium]

- **Evidence (SV):** Bands (30k–80k, 12k–35k seeds/ac) and crop rates resolve, but `seedPopulationForCrop` is called only for canola (crop-completion.ts:883). `createCropStand` stores `populationFactor` from seedUnits/targetUnits, not from the flower population row.
- **Exact fix:** Thread the resolved flower population into `CropStandInput` (phenology.ts:254) at crop-completion.ts:883 and crop-zones.ts, and use it in emergence/yield.
- **Symbol targets:** `catalog/seed-populations.ts#seedPopulationForCrop; engine/crop-completion.ts:883; engine/phenology.ts#createCropStand`
- **Positive regression:** 45,000 vs 18,000 seeds/ac produce distinct persisted flower stands.
- **Negative regression:** Out-of-band rates are rejected or discounted rather than silently planted.

### F-04 — No flower-specific saved-seed / identity rule [Medium]

- **Evidence (SV):** The generic `SEED_LICENSE_REQUIRED` gate is live, but `seedLotPlantingEligibility` (varieties.ts:334) has no flower-branch restriction on saving or relicensing a cut-flower hybrid.
- **Exact fix:** Add a flower-crop branch keyed on `FLOWER_CROP_IDS` (schemas.ts:68) in `seedLotPlantingEligibility`.
- **Symbol targets:** `engine/varieties.ts#seedLotPlantingEligibility; catalog/schemas.ts#FLOWER_CROP_IDS`
- **Positive regression:** A saved cut-flower hybrid lot is refused with a specific code.
- **Negative regression:** A certified flower lot remains plantable.

### F-05 — Prompt premise is stale [Low]

- **Evidence (SV):** The prompt asserts no flower seed SKUs, no crops and no population rows. Current source has two seed SKUs, both crop ids and both population bands; plug SKUs and varieties remain absent. The audit re-derived status from source instead of the premise.
- **Exact fix:** Refresh the prompt/design note to distinguish seed SKUs (present) from plug SKUs and varieties (absent).
- **Symbol targets:** `prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md (reference only; not modified)`
- **Positive regression:** Catalog lint enumerates both flower seed SKUs and both flower crops.
- **Negative regression:** No audit records a false "missing SKU/crop/population" finding.

## Non-findings (source-verified PASS)

