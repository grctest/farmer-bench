# Stage 1: Identity and catalog

Entity `compost`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Engine profile | `AMENDMENT_PROFILES.compost = {costCentsPerAcre 4200, uptakeFactor 1.04, waterHoldingUplift 0.08, nitrogenCreditKgHa 18, persistenceDays 365}` ([[../../../src/farmbench/engine/soil-amendments.ts]]:28-37). | source-verified |
| Catalog product | `compost` exists as a catalog `soil_amendment` product at `{4200, acre}` ([[../../../src/farmbench/catalog/data/products/soil_amendment.json]]:21-30). | source-verified |
| Id gate | `isAmendmentId` accepts `compost` (soil-amendments.ts:77-79). | source-verified |
| Price authority | The charge uses the catalog price, not the caller: `catalogAmendmentPriceCentsPerAcre` reads `soil_amendment.json` (soil-amendments.ts:91-100, 239-245, 276-278). | source-verified |
| Duplicate authority | `AMENDMENT_PROFILES.compost.costCentsPerAcre` repeats the catalog 4,200 but is not used for pricing. | source-verified |

## Trace

- Public action: `apply_soil_amendment` ([[../../../src/farmbench/tools/registry/soil-amendments.ts]]:20-44).
- Handler: `applySoilAmendment` (soil-amendments.ts:221).
- The catalog row and the engine profile are separate declarations of the same price.

## Stage verdict

**Pass** for identity and price authority; the duplicated constant is recorded as C-4.
