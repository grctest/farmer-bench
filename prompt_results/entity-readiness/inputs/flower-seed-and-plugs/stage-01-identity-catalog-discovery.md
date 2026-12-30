# Stage 1 — Identity, catalog and discovery

## Scope

Verify that `loadProductCatalog`/`ProductCatalogSchema` load distinct flower seed and plug
SKUs with validated price and units, that `CROP_IDS` admits `cut_flowers` and
`sunflower_flowers` as crops, that `seed-*` ids validate through `isSeedProductId`, that a
plug SKU is distinguishable from a seed SKU, and that no single generic SKU collapses the
three crops (`cut_flowers`, `sunflower_flowers`, oilseed `sunflower`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed (catalog) | PASS | `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `cut_flowers`, `sunflower_flowers` (lines 44-64); `FLOWER_CROP_IDS` = both (line 69) |
| Exposed (SKUs) | PASS | `src/farmbench/catalog/data/products/seed.json` has `seed-cut_flowers` (8 c/seed), `seed-sunflower_flowers` (12 c/seed), `plug-cut_flowers` (45 c/cell), `plug-sunflower_flowers` (60 c/cell) |
| Schema validation | PASS | `src/farmbench/catalog/products.ts#InputProductSchema`/`ProductCategoryFileSchema` validate price (`base_price.amount_cents` integer ≥ 1, `unit` string) and `category: 'seed'` |
| Crop contract | PASS | `src/farmbench/catalog/crops.ts#loadCropCatalog` → `#parseCropCatalog` → `#assertFlowerCropContract` forces `stand_life_years: 1`, `per_cut` GDD, cutting plan, `bunch/ac` yield and `bunch` price |
| Distinct identity | PASS | ids are distinct strings; `seedProductIdForCrop` (`input-market.ts`) yields `seed-cut_flowers` / `seed-sunflower_flowers`, never the oilseed `seed-sunflower` |
| Plug vs seed identity | **FAIL** | `src/farmbench/engine/input-market.ts#isSeedProductId` (lines 516-522) only matches `seed-*`, `seed`, `*_seed`; `plug-*` is excluded |
| Constant conflict | **FAIL** | both plug SKUs carry `category: "seed"` in `seed.json`, so category-based checks (deposit) treat them as seed while `isSeedProductId` (cancel fee, `diversified-enterprises` sale refusal) does not |

## Trace

1. `TOOL_REGISTRY` → `order_input` (`src/farmbench/tools/registry/inputs.ts:158`) resolves
   the product from `context.catalog.products.products` (`find id === productId`).
   `productId` aliases are only `product`/`item`; no crop-name lookup.
2. `loadProductCatalog` → `ProductCatalogSchema` → `seed.json`; the manifest for
   `coop_standard` (`src/farmbench/catalog/data/products/manifest.json`) lists `seed` and
   loads via `src/farmbench/catalog/products.ts`.
3. `CROP_IDS` is the closed 17-id union and `CropIdSchema` derives from it
   (`src/farmbench/catalog/schemas.ts:83`).
4. `src/farmbench/catalog/crops.ts#loadCropCatalog` loads one JSON per crop, checks filename
   = id, calls `parseCropCatalog`, and `assertFlowerCropContract` (line 150) enforces flower
   identity.
5. `isSeedProductId` (line 516) has live callers in `src/farmbench/engine/diversified-enterprises.ts:338`
   and `src/farmbench/engine/input-market.ts#cancelInputOrder` (line 420). It does not know
   about the plug ids.

## Findings

- **FLW-04 (Critical)** — `plug-cut_flowers` and `plug-sunflower_flowers` are products,
  but are not seed products by `isSeedProductId`; the seed-order/cancel/refusal paths
  disagree with their `category: "seed"`.
- **FLW-01 (Critical)** — the plug SKUs are catalog-visible and orderable, but the planting
  identity path in `seedProductIdForCrop` (`seed-${cropId}`) cannot accept a plug lot.

## Fixes

- Add `productId.startsWith('plug-')` (or a shared `isSeedOrPlugProductId`) inside
  `src/farmbench/engine/input-market.ts#isSeedProductId`, and use it consistently in
  `cancelInputOrder`, `diversified-enterprises.ts:338` and the sale-refusal gate.
- Add an explicit `form: 'seed' | 'plug'` or `seeds_per_unit` field to the flower product
  rows in `src/farmbench/catalog/data/products/seed.json` and validate it in
  `src/farmbench/catalog/products.ts#InputProductSchema`.
- In `src/farmbench/catalog/crops.ts#loadCropCatalog`, add a seam check that every
  `CROP_IDS` flower crop has at least one loadable `seed-*`/`plug-*` SKU with a compatible
  unit.

## Regression scenarios

- Positive: `loadProductCatalog()` returns all four SKUs; `isSeedProductId('plug-cut_flowers')`
  is true; ordering `plug-cut_flowers` shows a deposit and a restocking fee on cancel.
- Negative: an unknown id (e.g. `seed-cut_flowers_hybrid` or `seed-sunflower_flowers_unit`)
  is rejected with `UNKNOWN_ID`; a product with a `seeds` unit cannot be given a `cell`
  unit without schema failure.

## Status

- Evidence class: **source-verified**
- Runtime probe: not performed
- Outcome: **Partially functional** (catalog exists; plug identity is inconsistent)
