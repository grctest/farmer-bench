# Stage 2 — Catalog lookup

The agent must look up one catalog product per young-stock cohort. The catalog has a `beef-calf` product row at $1,500/head that a calf can legitimately be processed into, but it has **no piglet product row** and no per-head young-pig product of any kind. The only swine product is `pork` at 75¢/lb, which is a live-hog weight product, not a piglet. This is the central coverage gap of the persona.

## What works

- `beef-calf` exists as a catalog livestock product: id `beef-calf`, name "Beef calf", `base_price: 150000¢/head`, category `livestock`, supplier `breeding_stock` (`src/farmbench/catalog/data/products/livestock.json:115-129`). [[lat.md/catalog-domains#Products, markets, and finance]]
- The `beef_cow_calf` animal definition lists `beef-calf` among its products (`src/farmbench/catalog/data/animals/animals.json:41-47`), so `process_livestock` accepts `product:'beef-calf'` for a calf herd; seed-1 probe confirmed `process_livestock {herdId:'H-002',headCount:2,product:'beef-calf'}` → `OK` with a 2-head, $3,000 lot.
- `pork` exists as a catalog livestock product at 75¢/lb (`livestock.json:99-113`) and is listed for `swine` (`animals.json:95-101`), so a young pig can be converted to $0.75/lb pork; probe of two 70-day pigs yielded 44 lb / 3,300¢ of lot value.

## What is broken or missing for an AI agent

- **F-01 — no piglet product.** The full `livestock.json` product list (`livestock.json:4-226`) contains `eggs`, `honey_extracted`, `hatchery-chick`, `semen-straw`, `milk`, `wool`, `pork`, `beef-calf`, `cull-cow`, `graded-carcass`, `spent-hens`, `manure`, `lamb`, `meat-chicken` — no `piglet` row. Seed-1 probe: `sell_product {product:'piglet',qty:1}` → `UNKNOWN_ID {productId:'piglet'}` from the catalog lookup at `src/farmbench/tools/livestock/registry-livestock-sales.ts:172-177`.
- **No per-head young-pig basis.** `swine` animals list only `pork` and `manure` (`animals.json:95-101`), and `CULL_PRODUCT_BY_SPECIES.swine = 'pork'` (`src/farmbench/engine/animal-enterprises.ts:54-62`), so the only piglet-adjacent sale is weight-based pork. The persona cannot compare a calf price/head against a piglet price/head.
- **Piglets are not a distinct species or product seam.** Young pigs are just `swine` with `newbornHead` / creep-zone loss logic (`src/farmbench/engine/livestock-husbandry.ts:285-288`; `src/farmbench/engine/livestock-ration.ts:559-578`). There is no `piglet` id for `buy_livestock`, `process_livestock`, `speciesForLivestockProduct` or `sell_product` to resolve.
- Probe caveat: the pork sale itself was `RESIDUE_REJECTED {reason:'FOREIGN_MATTER',fineCents:30000,buyerStanding:60}` on seed 1, so even the substitute path is not a guaranteed cash landing without traceability/residue management.

## How to fix

- Add a `piglet` livestock product row to `src/farmbench/catalog/data/products/livestock.json` with a provisional per-head price, provenance and `PROVISIONAL_REGISTER` tag ([[lat.md/catalog-domains#Registers and realism data]]), and add `piglet` to the `swine` animal's `products` array in `animals.json`.
- Add `piglet` to `speciesForLivestockProduct` → `swine` and to `speciesIdsForLivestockProduct`, and add it to `CULL_PRODUCT_BY_SPECIES`/`RAW_MEAT_COLLECT_PRODUCTS` paths so `process_livestock` can mint a per-head piglet lot ([[lat.md/livestock#Herds]]).
- Add a catalog cross-reference assertion ([[lat.md/catalog-domains#Schema and validation]]) so every young-stock species in `animals.json` has at least one saleable product row, preventing a future silent coverage gap.

## Evidence

Source-verified: `livestock.json:4-226` (full list; no `piglet`), `:99-113` (pork), `:115-129` (beef-calf); `animals.json:41-47,95-101`; `animal-enterprises.ts:54-62`; `livestock-husbandry.ts:285-288`; `livestock-ration.ts:559-578`; `registry-livestock-sales.ts:172-177`. Seed-1 probe: `sell_product piglet` → `UNKNOWN_ID`; `process_livestock beef-calf` → OK ($3,000/2 head); `process_livestock pork` → OK (44 lb/3,300¢), `sell_product pork` → `RESIDUE_REJECTED`. See folder README.
