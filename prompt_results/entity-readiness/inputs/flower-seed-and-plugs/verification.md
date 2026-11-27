# Verification — `flower_seed_and_plugs`

All rows re-derived from current `src/`. No runtime probe, test suite or live provider was run.

| Symbol | Location | Live caller / status | Class |
|---|---|---|---|
| `loadProductCatalog` / `ProductCatalogSchema` | loader.ts:33,216; products.ts:177,211 | catalog load | source-verified |
| `CROP_IDS` / `FLOWER_CROP_IDS` | schemas.ts:43,68 | crop validation | source-verified |
| flower seed SKUs | catalog/data/products/seed.json | `order_input` product lookup | source-verified |
| `seedPopulationForCrop` / bands | seed-populations.ts:168-177,224 | crop-completion.ts:943 (canola only) | source-verified |
| `varietiesForCrop` / `rankVarietiesCanonical` | varieties.ts:189,278 | registry-work-order-planting.ts:59,1297 | source-verified |
| `placeInputOrder` / `deliverDueInputOrders` | input-market.ts:532,976 | inputs.ts / market-system.ts:715 | source-verified |
| `mintOrderedSeedLot` / `relicenseSeedLot` | input-market.ts:475,465 | order delivery / relicensing | source-verified |
| `requireSeedInventoryForPlantOrder` | input-market.ts:1297 | registry-work-order-planting.ts:33 | source-verified |
| `seedCostCentsPerAcre` / `grossRevenueCentsPerAcre` | economics.ts:76,59 | cropEconomicIndicators | source-verified |
| `buildObservation` | observe-views.ts:2353 | observation path | source-verified |
| `assertStateInvariants` | state/invariants.ts:104 | tick/effects | source-verified |

**Non-claims.** No plug SKU or flower variety claimed to exist. No population-to-stand claim. No dispatcher success or bunch-basis profit claim. Intermittent unreadable files were retried; no absent-symbol claim rests on a failed read.
