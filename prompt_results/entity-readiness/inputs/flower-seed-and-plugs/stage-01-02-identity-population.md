# Stages 1–2: Identity/catalog/discovery and seed populations/planting rates

## Stage 1: Identity, catalog and discovery

### Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Crop ids exist | `cut_flowers`, `sunflower_flowers` in `CROP_IDS` | `catalog/schemas.ts:43-61`, `FLOWER_CROP_IDS` `:68` | source-verified |
| Crop catalog rows load | `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json` (`category: flowers`) | `catalog/data/crops/*.json:1-62` | source-verified |
| Seed SKUs load | `seed-cut_flowers` 8c/seed, `seed-sunflower_flowers` 12c/seed | `catalog/data/products/seed.json:245-276` | source-verified |
| Plug SKUs load | `plug-cut_flowers` 45c/cell, `plug-sunflower_flowers` 60c/cell, `category: seed` | `catalog/data/products/seed.json:277-308` | source-verified |
| Seed id validator | `isSeedProductId` = startsWith `seed-` \|\| `seed` \|\| endsWith `_seed` | `engine/input-market.ts:516-522` | source-verified |
| Product schema/loader | `loadProductCatalog` / `ProductCatalogSchema` | `catalog/products.ts` | source-verified |

`CROP_IDS` admits both flower crops and `isCatalogCropId` is a pure membership test over it (`schemas.ts:91-93`). The three-crop distinction is preserved: `sunflower` (oilseed), `sunflower_flowers` (cut-stem ornamental) and `cut_flowers` are separate crop ids and separate crop JSON files; there is no alias table collapsing them in the catalog.

However `isSeedProductId('plug-cut_flowers')` is **false** because the plug ids neither start with `seed-`, equal `seed`, nor end with `_seed`. The `plug-*` SKUs therefore do not share the seed-order economics (deposit, restocking fee on cancellation, seed branch of diversified enterprises), even though their `category` is `seed`.

**Stage 1 verdict: Partially functional.** Seed SKUs and both crops are exposed; plug SKUs are exposed in the catalog but not recognized as seed by the shared predicate.

## Stage 2: Seed populations and planting rates

### Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Population band | `cut_flowers` 30k–80k, `sunflower_flowers` 12k–35k, basis planted | `catalog/seed-populations.ts:168-177` | source-verified |
| Rate conversion | `seeds/ac` returns quantity directly; lb/bu need `SEED_COUNT_ROWS` | `seed-populations.ts:203-221` | source-verified |
| Flower seed-count rows | **Absent** from `SEED_COUNT_ROWS` | `seed-populations.ts:68-86` | source-verified |
| Catalog seed rates | 45,000 seeds/ac (cut), 18,000 seeds/ac (ornamental) | `crops/cut_flowers.json:33`, `crops/sunflower_flowers.json:32` | source-verified |
| Population reaches stand | `planterPopulationFactor = seedUnits/(seedRate*acres)` feeds yield | `engine/crop-completion.ts:788-791, 930-934, 1010` | source-verified |
| Band persisted consumer | `seedPopulationForCrop` used by read tool and canola target only | `tools/registry/w3-read-tools.ts:101,381`; `crop-completion.ts:1031-1034` | source-verified |
| Varieties (catalog) | Flower variety rows exist | `catalog/data/varieties/varieties.json:95-131` | source-verified |
| Varieties (engine, planting) | Engine `VARIETIES` has **no** flower rows; `varietiesForCrop` filters it | `engine/varieties.ts:30-186,190-192` | source-verified |

The population band resolves and is accepted because both flower seed rates are already in `seeds/ac`, so the missing `SEED_COUNT_ROWS` entries are not exercised today. If a flower rate were published in `lb/ac` or a plug tray in `cell/tray`, `seedRateSeedsPerAcre` returns `null` and `assertSeedPopulations` throws (`seed-populations.ts:268-281`).

The actual planted population does reach the stand: the plant order's `seedUnits` over `catalogRate*acres` becomes `planterPopulationFactor`, which scales `yieldPopulationFactor` and the `createCropStand` input (`crop-completion.ts:930-934, 1102-1136`). What does **not** reach the stand is the `SeedPopulationBand` itself; for flowers it is read-only display (the only persisted `targetPlantsPerAcre` consumer is canola, `crop-completion.ts:1031-1034`).

Flower varieties exist only in catalog JSON. The planting registry imports `varietiesForCrop` from `engine/varieties.ts` (`registry-work-order-planting.ts:67-73`), whose `VARIETIES` array stops at canola (`varieties.ts:30-186`). `varietiesForCrop('cut_flowers')` therefore returns `[]`, so the engine variety ranker and the zoned-variety cold tolerance are inert for flowers. Correction from the enhancement pass: the plant handler still accepts a catalog flower variety id and applies its seed-cost premium (`registry-work-order-planting.ts:694-708,1035-1043`), and `rankVarietiesCanonical` ranks catalog varieties in the response (`:1651-1658`), so the gap is the engine list, not the whole variety capability.

**Stage 2 verdict: Partially functional.** Population bands and stand-population propagation work; plug-tray population has no representation; engine `VARIETIES` has no flower rows (catalog variety selection works).
