# Stage 2 — Product existence

The agent needs each documented animal product to be in the catalog and reachable by a public sale tool. **Partly works:** wool and `graded-carcass` are catalogued livestock products with a live sale handler; fish is produced and sold through a dedicated tool but has no catalog entry, so the general `sell_product` route rejects it.

## What works

- `src/farmbench/catalog/data/products/livestock.json` contains the `wool`, `lamb`, `graded-carcass`, `cull-cow` and other livestock products; `speciesForLivestockProduct` maps `wool → sheep` and `graded-carcass → feedlot` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:75-97`), and `productQualityMultiplier` now prices any lot grade (`:323-346`).
- `shear_wool` is registered (`src/farmbench/tools/registry/crop-animal-expansion.ts:331-355`) and calls `shearWool`, which mints a saleable `wool` lot (`src/farmbench/engine/animal-enterprises.ts:149-188`).
- `process_livestock` is registered (`src/farmbench/tools/registry/animal-care.ts:820-991`) and mints a catalog-priced `graded-carcass` (or other cull) lot via `liveStockProductLotAmounts` (`animal-enterprises.ts:65-100`). [[lat.md/catalog-domains#Products, markets, and finance]]
- Fish has a full public tool chain: `build_fish_pond`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status` and `manage_fish_pond` (`crop-animal-expansion.ts:357-585`), all dispatched through the registry.

## What is broken or missing for an AI agent

- **F-03:** `grep` over `src/farmbench/catalog/data/products/**` finds no `fish` product, so `sellLivestockProduct` returns `UNKNOWN_ID` (`registry-livestock-sales.ts:228-233`) for it; the agent must discover `sell_fish` separately.
- **F-01:** even though the products exist, `wool` and `graded-carcass` lots are always graded `'A'` (`animal-enterprises.ts:183`, `animal-care.ts:973`), so the "grade" dimension of product existence is nominal only.
- `sellLivestockProduct` requires a source herd for every catalogued livestock product except `honey_extracted` (`NON_ANIMAL_LIVESTOCK_PRODUCTS`, `registry-livestock-sales.ts:114-130`), so an agent cannot sell an already-minted wool lot without a remaining sheep herd — `headRemoved` is only forced for `unit === 'head'` (`:794-813`).

## How to fix

1. Add a provisional `fish` catalog product with `source_register`/`PROVISIONAL_REGISTER` provenance and route `sell_fish` through `settledLotPriceCents`.
2. Write state-derived grades at both lot-mint sites (F-01).
3. Allow product-lot sales without a live source herd when the lot already exists and no live head is claimed; document the species mapping rule.

## Evidence

`src/farmbench/catalog/data/products/livestock.json`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:75-130,228-233,794-813`; `src/farmbench/tools/registry/animal-care.ts:820-991`; `src/farmbench/tools/registry/crop-animal-expansion.ts:331-585`; `src/farmbench/engine/animal-enterprises.ts:65-100,149-188`. [[lat.md/catalog-domains]] [[lat.md/tool-catalog#Markets and logistics]] Probe unavailable (shared-mount EIO).
