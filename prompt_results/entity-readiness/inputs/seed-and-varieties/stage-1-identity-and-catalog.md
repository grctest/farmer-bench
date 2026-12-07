# Stage 1 — Identity and catalog

Goal: seed SKUs and variety ids are catalog-backed with validated price, units and provenance.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Seed SKUs | `catalog/data/products/seed.json` | source-verified |
| Seed SKU count | 17 `seed-*` ids (`seed-corn` … `seed-sunflower_flowers`) | source-verified |
| Variety ids | `catalog/data/varieties/varieties.json:5-125` | source-verified |
| Variety count | 13 ids | source-verified |
| Product schema (price/unit/provenance) | `catalog/products.ts:73-103` | source-verified |
| Crop id authority | `catalog/schemas.ts:43` `CROP_IDS` | source-verified |
| Engine variety table | `engine/varieties.ts:30-186` `VARIETIES` | source-verified |
| Catalog variety loader | `catalog/varieties.ts:41` `varietiesForCropFromCatalog` | source-verified |

## Trace

`loadProductCatalog` validates every seed row against `InputProductSchema`; `parseProductCatalog` rejects duplicate ids and unknown suppliers/indices (`products.ts:288-352`). Variety rows are loaded by the catalog layer and merged with the engine table in `rankVarietiesCanonical` (`engine/varieties.ts:279-327`).

## Assessment

Catalog identity is sound. Counts in the prompt are stale (**SV-01, Low**), and the engine/catalog variety tables overlap (**SV-05, Medium**). Stage verdict: **partially functional**.
