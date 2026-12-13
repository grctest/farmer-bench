# Stage 1 - Identity, catalog and discovery

Distinct flower seed/plug SKUs must load with validated price and units, both flower crops must be admitted, and no generic SKU may collapse them.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| `cut_flowers` and `sunflower_flowers` are crop ids | Pass | source-verified | `src/farmbench/catalog/schemas.ts#CROP_IDS:59-60`; `#FLOWER_CROP_IDS:68` |
| Crop catalogs load | Pass | source-verified | `src/farmbench/catalog/crops.ts#loadCropCatalog`; `src/farmbench/catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`; seed populations asserted at `crops.ts:110` |
| Distinct seed SKUs | Pass | source-verified | `src/farmbench/catalog/data/products/seed.json:246-277`: `seed-cut_flowers` 8c/seeds, `seed-sunflower_flowers` 12c/seeds |
| Distinct plug SKUs | Pass | source-verified | `seed.json:278-306`: `plug-cut_flowers` 45c/cell, `plug-sunflower_flowers` 60c/cell, each noted as a 50-cell tray |
| Price/unit validated by the product schema | Pass | source-verified | `src/farmbench/catalog/products.ts#ProductCatalogSchema`; `#parseProductCatalog` |
| `isSeedProductId` recognizes every flower seed/plug SKU | **Fail for plugs** | source-verified | `src/farmbench/engine/input-market.ts#isSeedProductId:516-522` accepts `seed-*`, `seed` and `*_seed` only; `plug-*` returns false |
| No generic SKU collapses the three crops | Pass | source-verified | Product ids embed the crop id; `seedProductIdForCrop(cropId) = seed-${cropId}` (`input-market.ts:1371-1373`); no `seed-flower` alias exists |
| Distinct varieties | Pass | source-verified | `src/farmbench/catalog/data/varieties/varieties.json`: two rows each for `cut_flowers` and `sunflower_flowers` |

## Full trace

- **Public tool:** `order_input` (buy), `plant_field` (use), `get_seed_population_guide` (`src/farmbench/tools/registry/w3-read-tools.ts:381`).
- **Handler:** `src/farmbench/tools/registry/inputs.ts:165-455+`; `src/farmbench/tools/registry-work-order-planting.ts`.
- **Mutation:** catalog only; inventory on order delivery.
- **Night caller:** none for identity.
- **Observation:** `pendingInputs`, `get_inventory`, seed-population guide.
- **Ledger effect:** none at identity.
- **Source symbols:** `CROP_IDS`, `FLOWER_CROP_IDS`, `loadCropCatalog`, `ProductCatalogSchema`, `isSeedProductId`.
- **Evidence class:** source-verified.

## Analysis

The catalog identity is real and crop-specific: two flower crops, two seed SKUs, two plug SKUs, and varieties. The weak link is the plug SKU's classification. It is a `seed`-category product with unit `cell`, yet the engine's seed identity helper does not recognize it, so anything keyed on `isSeedProductId` treats a plug order as a non-seed. That is the first leg of FLW-01.

## Stage findings

- **FLW-01 (High):** plug SKUs are outside the seed identity used by planting.
- **FLW-04 (Low):** plug ids miss `isSeedProductId` consumers such as the cancellation fee.
