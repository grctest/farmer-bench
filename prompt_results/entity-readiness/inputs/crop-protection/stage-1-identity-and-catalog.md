# Stage 1 — Identity and catalog

Goal: catalog supplies the SKUs with validated price, units and provenance.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Catalog SKUs | `catalog/data/products/crop_protection.json:4-55` (5 products) | source-verified |
| Unit is `L` for every SKU | `crop_protection.json` `base_price.unit` | source-verified |
| Schema validates price/unit/provenance | `catalog/products.ts:73-103` | source-verified |
| Category included | `catalog/products.ts:9-21` (`crop_protection`) | source-verified |
| Label table | `engine/application-constraints.ts:696-769` `CROP_PROTECTION_LABELS` | source-verified |
| SKUs with labels | all 5 ids present in the label table | source-verified |

## Trace

The catalog is validated and loaded by `loadProductCatalog` (`products.ts:211-260`) with duplicate-id and supplier checks (`:288-352`). The engine label table is keyed by the same ids.

## Assessment

Identity is complete today. The label table is a manually duplicated authority: a future catalog SKU with no label would silently bypass max-rate and PHI checks (**CP-03, Medium**). Stage verdict: **fully functional** with a latent Medium.
