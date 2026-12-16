# Stage 2 — Catalog lookup

Question: compare `beef-calf` and any piglet row in
`src/farmbench/catalog/data/products/livestock.json`; is a product id available for each species?

## What works

- **source-verified** `src/farmbench/catalog/data/products/livestock.json` contains 15 product rows, including both `beef-calf` and `piglet`, plus `pork`, `cull-cow`, `lamb`, `meat-chicken`, `spent-hens`, `eggs`, `milk`, `honey_extracted` and others.
- **source-verified** Both rows carry a `base_price` (amount and unit) used by `livestockProductBaseQuoteCents` as the single base handed to `settledLotPriceCents` (`registry-livestock-sales.ts:208-212`).
- **source-verified** The catalog loader validates the product manifest through the shared Ajv schema, so a malformed row fails at load (`lat.md/catalog-domains.md:35`).

## What is missing for an agent

- **source-verified** The piglet row exists but there is no separate `weaned_piglet`/`calf` product family beyond what is listed; the mapping for `weaned_piglet` exists in code even though it is not in the catalog list above, so a code alias can point at a non-catalogued id (it is only used when the caller names it).

No missing coverage found for the two named products.
