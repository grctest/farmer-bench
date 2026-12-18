# Stage 2 - Catalog lookup

**Question:** compare `beef-calf` and any piglet row in `src/farmbench/catalog/data/products/livestock.json`; is a product id available for each species?

## What the docs say

- [[catalog-domains#Products, markets, and finance]]: product rows are the data contract; `parseProductCatalog` validates the manifest and bundle assembly rejects dangling references.
- [[catalog-loaders#Animals, apiary, genetics]]: animal ids are a closed union, and an animal's `products` list is what processing validates against.
- [[livestock#Herds]]: the catalog `base_price` is the single base the sale authority hands to settlement.

## What the code does

Both rows exist in `src/farmbench/catalog/data/products/livestock.json`:

| Product | Unit | Base price | Provenance | Line |
|---|---|---|---|---|
| `beef-calf` | head | 150,000 c | `estimate` / low | 114-129 |
| `piglet` | head | 5,000 c | `estimate` / low | 130-145 |

The piglet row is explicitly annotated "Provisional weaned piglet; young-stock sale counterpart to beef-calf."

The animal catalog advertises the matching products: `swine.products = ["pork","piglet","manure"]` and `beef_cow_calf.products = ["beef-calf","cull-cow","manure"]` (dairy also lists `beef-calf`), `src/farmbench/catalog/data/animals/animals.json`. The category is listed in the product manifest (`src/farmbench/catalog/data/products/manifest.json`).

The price is consumed by `livestockProductBaseQuoteCents` as `max(0, product.base_price.amount_cents)` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:223-227`) and handed to `settledLotPriceCents` (`:677-683`).

## Assessment

**Works:** both species have a catalog product id with a positive, integer head price and a matching animal `products` entry; the bundle loads them as ordinary livestock products.

**Broken or missing for an AI agent:**
- Both prices are flat per head and ignore weight, age and grade band: a 250 kg weaned calf, a 550 kg finished beef animal and a newborn all quote 150,000 c as `beef-calf`; a 7 kg weaner and a 140 kg market hog both quote 5,000 c as `piglet`. See F6.
- The catalog rows are not registered in the crop market state, so the observation's `saleableLots` quote for these lots is zero (stage 8).
- The `process_livestock` description lists `beef-calf` but omits `piglet` (`src/farmbench/tools/registry/animal-care.ts:1163`), so a text-only agent may not discover that swine can mint piglet lots.

**Fix:** give young-stock rows weight- or age-banded prices (or a per-unit formula in the engine, not a caller price), and list every mappable product in the processing tool description. Adding a row is otherwise a clean data change; no code switch falls back to another species.
