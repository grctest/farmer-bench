# Stage 4 - Forage sale

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/markets.ts#sell_forage` (687-897), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`.

## What works

`sell_forage` (`markets` domain, order 51.9, phase M/A/E) is registered and reachable. It:

- validates product (hay/silage) and positive quantity;
- applies the shared gates: `lotConsumptionBlock`, lien guard, contract-review block and wet-bale combustion block;
- prices from the engine: catalog price × RFV band × (1 - spoilage), capped through `settledLotPriceCents` by the lot's book value and grade;
- adds the state-derived certification premium;
- settles through `sellSpotLot` with `allowCallerPriceFloor` disabled and the engine quote authoritative;
- echoes any caller price/grade/crop keys in `ignoredArgs`.

## What is broken

No functional defect on the sale. A caller cannot set the price; the only inputs are lot id, product and quantity.

## Fix

None.
