# 02 — Catalog lookup

## Scope

Compare `beef-calf` and any piglet row in `src/farmbench/catalog/data/products/livestock.json`; is a product id available for each species?

## Catalog rows found

| Product id | Name | Category | Base price | Unit | Notes |
|---|---|---|---|---|---|
| `beef-calf` | Beef calf | `livestock` | 150,000¢ | `head` | "Provisional feeder calf." |
| `piglet` | Piglet | `livestock` | 5,000¢ | `head` | "Provisional weaned piglet; young-stock sale counterpart to beef-calf." |

Both rows exist in `src/farmbench/catalog/data/products/livestock.json` (lines 115 and 131) with `supplier_id: "breeding_stock"` and `confidence: "low"`.

The species catalog `src/farmbench/catalog/data/animals/animals.json` advertises them consistently:

- `beef_cow_calf.products = ["beef-calf", "cull-cow", "manure"]`
- `dairy_cow.products = ["milk", "beef-calf", "cull-cow", "manure"]`
- `swine.products = ["pork", "piglet", "manure"]`

## Wider livestock product coverage

The full livestock product list in the same file is:

`eggs`, `honey_extracted`, `hatchery-chick`, `semen-straw`, `milk`, `wool`, `pork`, `beef-calf`, `piglet`, `cull-cow`, `graded-carcass`, `spent-hens`, `manure`, `lamb`, `meat-chicken`.

`isMappedLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:196`) resolves only:

- mapped to a species: `eggs`, `spent-hens`, `milk`, `wool`, `lamb`, `pork`, `piglet`, `beef-calf`, `cull-cow`, `graded-carcass`, `meat-chicken`
- explicitly non-animal: `honey_extracted`

That leaves **`hatchery-chick`, `semen-straw` and `manure` unmapped**. `sell_product` rejects them as `INVALID_SALE` with the reason `catalogued livestock product has no source species mapping`.

`hatchery-chick` is a young-stock catalog row with no code caller at all in `src/` — there is no production path and no sale path for it.

## Runtime evidence (`runtime-probed`, seed 1)

`probes/probe-catalog.ts`:

- `isMappedLivestockProduct('beef-calf') === true`, `isMappedLivestockProduct('piglet') === true`, `isMappedLivestockProduct('honey_extracted') === true`.
- `isMappedLivestockProduct('hatchery-chick') === false`, `'semen-straw' === false`, `'manure' === false`.
- A direct `sell_product { product: 'hatchery-chick', quantity: 5 }` call returns `INVALID_SALE { reason: 'catalogued livestock product has no source species mapping' }`.

## What works

- The two young-stock rows this prompt cares about exist, have prices and units, and are listed on both `beef_cow_calf` and `swine` animal rows.
- `beef-calf` is also listed on `dairy_cow` (a dairy calf outlet).

## What is broken or missing for an AI agent

- **F-05 (Medium): three catalog livestock rows have no sale mapping.** `hatchery-chick` (a young-stock product) has no producer and no settlement path; `semen-straw` and `manure` are rejected by `sell_product` with a species-mapping error that does not explain they are non-saleable inputs.

## Fix

- Either add `hatchery-chick` to `NON_ANIMAL_LIVESTOCK_PRODUCTS` and give it a real producer in the poultry hatchery tools, or remove the row from the catalog.
- For `semen-straw` and `manure`, either map them to their owning non-animal flow (explicit exemptions) or reject them with a specific `NOT_FOR_SALE` reason rather than the misleading species-mapping message.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **pass for beef-calf and piglet**; **gap for hatchery-chick / semen-straw / manure**.
