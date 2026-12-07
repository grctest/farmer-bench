# Stage 1 — Identity and catalog

Goal: `biochar` is a catalog-backed input with an engine profile, state-derived price/units, and 730-day duration.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Engine profile `biochar` | `src/farmbench/engine/soil-amendments.ts:38-46` | source-verified |
| Profile price 9,800¢/ac | `soil-amendments.ts:41` (`costCentsPerAcre`) | source-verified |
| Catalog price 9,800¢/acre | `src/farmbench/catalog/data/products/soil_amendment.json:31-40` | source-verified |
| Catalog schema validates price/unit | `src/farmbench/catalog/products.ts:73-103` `InputProductSchema` | source-verified |
| Catalog loaded and ID-checked | `products.ts:211-260` `loadProductCatalog`, `:288-352` `parseProductCatalog` | source-verified |
| Charge price authority | `soil-amendments.ts:239-245` reads catalog via `catalogAmendmentPriceCentsPerAcre` (`:91-100`) | source-verified |
| 730-day duration | `soil-amendments.ts:45` `persistenceDays: 730`; `:304-307` `untilDay`/`untilYearIndex` | source-verified |
| Catalog domain includes amendment | `products.ts:9-21` `ProductCategorySchema` has `soil_amendment` | source-verified |

## Trace

- Public tool: `apply_soil_amendment` (`src/farmbench/tools/registry/soil-amendments.ts:21-45`), registered at `src/farmbench/tools/registry.ts:153`.
- Handler reads `fieldId`/`amendmentId` (`registry/soil-amendments.ts:28-30`), validates it is a profile (`isAmendmentId`, `soil-amendments.ts:77-79`), then calls `applySoilAmendment`.
- Price is derived from the bundled catalog, never from the caller. `AMENDMENT_PROFILES[].costCentsPerAcre` is **not read** by the charge path.
- Unit is `acre`; inventory consumption requires `lot.unit === 'acre'` (`soil-amendments.ts:129`).

## Assessment

The entity is catalog-backed with a validated price and a real 730-day profile. The caller cannot supply a price. **One Low finding** (BC-02): two price authorities exist (profile `costCentsPerAcre` vs catalog `base_price.amount_cents`); only the catalog one is used, so the profile field is dead drift risk.

Stage verdict: **fully functional** for identity, with a Low duplication caveat.
