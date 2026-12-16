# Stage 6 - Byproduct path

- Status: **works** through generic product/bulk-lot sales; no dedicated byproduct channel.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/markets.ts#sell_product` (899), `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `#NON_ANIMAL_LIVESTOCK_PRODUCTS`, `src/farmbench/tools/registry/manure.ts#sell_bulk_lot` (19.2).

## What works

- Livestock byproducts (wool, honey, eggs, milk, etc.) settle through `sellLivestockProduct` at catalog prices with the shared sale gates; the byproduct product-unit map (`productUnitsByProductId`) is read from herd state.
- Bulk manure/byproduct lots sell through `sell_bulk_lot` at the catalog price, ignoring caller prices.

## What is broken

"Byproduct" is not a distinct sale path: the prompt's `sellLivestockProduct` byproduct branch is the ordinary livestock-product branch, and forage "byproduct" is the general hay sale. There is no no-op branch, but there is no byproduct-specific channel either.

## Fix

If byproduct differentiation matters, add an explicit byproduct product class/channel; otherwise the generic paths are adequate and should be documented as such.
