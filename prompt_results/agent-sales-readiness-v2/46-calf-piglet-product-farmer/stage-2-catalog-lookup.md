# Stage 2 — Catalog lookup

The agent looks up a catalog product for each young-stock cohort. Current source confirms a per-head `beef-calf` row and a per-pound `pork` row, but **no piglet row and no per-head young-pig product at all** — half the persona's edge is unrepresentable.

## What works

- `src/farmbench/catalog/data/products/livestock.json:115-129` defines `beef-calf` with `base_price.amount_cents = 150000` and `unit = 'head'`, `supplier_id = 'breeding_stock'`, provenance marked provisional. The row is loadable through the validated product catalog ([[lat.md/catalog-domains#Schema and validation]]).
- `src/farmbench/catalog/data/animals/animals.json:41-47` permits `beef_cow_calf` to produce `beef-calf`, so `process_livestock` can mint a saleable calf lot.
- `pork` exists at 75¢/lb (`livestock.json:99-113`) and `swine` may produce it (`animals.json:95-101`), giving a live-hog value path for mature pigs.

## What is broken or missing for an AI agent

- **No `piglet` product row.** A full read of the 227-line `livestock.json` finds no `piglet` id. `sell_product {product:'piglet'}` cannot resolve a catalog product and returns `UNKNOWN_ID` at `registry-livestock-sales.ts:216-220`.
- **No per-head young-pig price basis.** The only swine product is `pork`, priced by weight (75¢/lb). A young pig can only be processed to pork, a different product and price basis from the persona's intended head-count edge; `livestockProductLotAmounts` derives quantity from `avgWeightKg`/`DEFAULT_CULL_WEIGHT_KG` (`src/farmbench/tools/registry/animal-care.ts:918-926`), so a piglet lot is a small pounds-based lot, not a head-based product.
- **`animals.json:95-101` lists only `pork`/`manure` for `swine`**, so `process_livestock` rejects a requested `piglet` product at `animal-care.ts:864-874` (`UNKNOWN_PRODUCT`).

## How to fix

- Add a `piglet` row to `livestock.json` with a provisional per-head price and provenance (`confidence:'low'`), and add `piglet` to the `swine` animal's `products` in `animals.json`.
- Extend `CULL_PRODUCT_BY_SPECIES` / `RAW_MEAT_COLLECT_PRODUCTS` so `process_livestock` can mint a per-head piglet lot, and add `piglet → swine` to both species-mapping functions (Stage 3).
- Add a catalog cross-reference assertion forbidding a young-stock species with no saleable per-head product ([[lat.md/catalog-domains#Schema and validation]]).

## Evidence

Source-verified: `catalog/data/products/livestock.json:4-226` (no `piglet` row; `pork` `:99-113`; `beef-calf` `:115-129`); `catalog/data/animals/animals.json:41-47,95-101`; `animal-care.ts:864-874,918-926`; `registry-livestock-sales.ts:215-220`. Runtime probe unavailable (F-09).
