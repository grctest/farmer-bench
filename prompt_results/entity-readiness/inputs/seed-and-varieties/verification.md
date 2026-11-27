# Verification — `seed-* / variety ids`

All rows re-derived from current `src/`. No runtime probe, test suite or live provider was run.

| Symbol | Location | Live caller / status | Class |
|---|---|---|---|
| `ProductCatalogSchema` / `loadProductCatalog` | products.ts:177,211; loader.ts:33,216 | catalog load | source-verified |
| `CROP_IDS` | schemas.ts:43-64 | crop validation | source-verified |
| `seedRateSeedsPerAcre` / `seedPopulationForCrop` | seed-populations.ts:203,224 | crop-completion.ts:943 (canola only) | source-verified |
| `varietiesForCrop` / `rankVarieties` | varieties.ts:189,197 | rankVarietiesCanonical (278) | source-verified |
| `rankVarietiesCanonical` | varieties.ts:278 | registry-work-order-planting.ts:59,1297 | source-verified |
| `placeInputOrder` / `mintOrderedSeedLot` | input-market.ts:532,475 | inputs.ts; delivery | source-verified |
| `requireSeedInventoryForPlantOrder` | input-market.ts:1297 | registry-work-order-planting.ts:33 | source-verified |
| `consumeSeedInventoryForPlantOrder` | input-market.ts:1355 | registry-work-order-planting.ts:1258 | source-verified |
| `createCropStand` | phenology.ts:352 | crop-completion.ts:1012; crop-zones.ts:497 | source-verified |
| `assertStateInvariants` | state/invariants.ts:104 | tick/effects | source-verified |

**Non-claims.** No fixed-seed 365-day dispatcher success claimed; no entity profit claimed; no claim that population reaches `createCropStand` (F-02). Intermittent unreadable files were retried; no absent-symbol claim rests on a failed read.
