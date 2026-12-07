# Stage 2 — Catalog lookup

Compare `beef-calf` and any piglet row in `livestock.json`; is a product id available for each species?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| `beef-calf` row | `catalog/data/products/livestock.json` (114-129), 150000 cents/head | source-verified | Present |
| `piglet` row | `catalog/data/products/livestock.json` (130-145), 5000 cents/head | source-verified | Present |
| Product schema/loader | `catalog/products.ts#parseProductCatalog` | source-verified (lat.md/catalog-domains.md:35) | Works |

## Trace

Both species have a catalog product row in the livestock category. `sellLivestockProduct` resolves the row from the loaded bundle (`context.catalog.products`) and rejects unknown or non-livestock ids with `UNKNOWN_ID` (registry-livestock-sales.ts:448-453).

## Agent view

- **Works:** a product id exists for each species.
- **Broken:** nothing at this stage; the prompt's "no piglet product" claim is contradicted by the catalog.
- **Fix:** none.
