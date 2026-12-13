# Stage 2 - Catalog lookup

Question: compare `beef-calf` and any piglet row in `src/farmbench/catalog/data/products/livestock.json`; is a product id available for each species?

## What works

- `beef-calf` exists: id `beef-calf`, unit `head`, base price 150,000 cents, supplier `breeding_stock`, provenance `estimate` / confidence `low` (`src/farmbench/catalog/data/products/livestock.json:114-129`).
- `piglet` exists: id `piglet`, unit `head`, base price 5,000 cents, supplier `breeding_stock`, provenance `estimate` / confidence `low`, with the note "Provisional weaned piglet; young-stock sale counterpart to beef-calf" (`livestock.json:130-145`).
- The product manifest is schema-validated at load by `parseProductCatalog` through the shared Ajv instance (`src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#parseProductCatalog`), and bundle assembly rejects dangling price-index/supplier references (`src/farmbench/catalog/loader.ts#buildCatalogBundle`).

## What is broken or missing

- No coverage defect: both young-stock species have a catalog row and both rows carry the `head` unit the weaning path expects.
- Calibration quality is weak, not broken: both rows are `low` confidence provisional estimates. This is already tracked in the provenance register; it does not block a sale but it means the absolute price is uncalibrated.

## Fix

No code fix required for coverage. If the price matters for scoring fairness, promote both rows to a sourced estimate through `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` rather than changing the settlement path.
