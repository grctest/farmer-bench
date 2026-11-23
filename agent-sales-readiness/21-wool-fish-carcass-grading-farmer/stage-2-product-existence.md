# Stage 2 — Product existence

The agent must confirm that each documented animal product is in the catalog and reachable by a public sale tool. Wool and graded carcass pass: both are catalogued livestock products and both have a production tool that mints or clips a saleable lot. Fish is a live enterprise with its own harvest/sale tools but no catalog product entry, so it cannot be sold through `sell_product` and its price is a provisional engine constant rather than a catalog quote.

## What works

- `wool` (base 113 cents/lb) and `graded-carcass` (210 cents/lb) are catalogued with `category: 'livestock'` (`src/farmbench/catalog/data/products/livestock.json:83-97,147-161`). `speciesForLivestockProduct` maps `wool`/`lamb` to `sheep` and `graded-carcass` to `feedlot` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:61-83`), and `speciesIdsForLivestockProduct` adds `beef_cow_calf` as a second carcass source (`:85-98`). [[lat.md/catalog-domains]]
- `sell_product` is registered (`src/farmbench/tools/registry/markets.ts:1033`) and delegates catalog-category livestock products to `sellLivestockProduct` (`markets.ts:1117-1119`; `src/farmbench/tools/registry/market-channels.ts:378`). `CULL_PRODUCT_BY_SPECIES` maps `feedlot → graded-carcass` (`src/farmbench/engine/animal-enterprises.ts:54-62`) and `process_livestock` mints a catalog-priced `graded-carcass` lot that `sell_product` accepts (`src/farmbench/tools/registry/animal-care.ts:794-801,930-977`). [[lat.md/tool-catalog#Markets and logistics]]
- `shear_wool` clips a sheep herd into a `productId: 'wool'`, unit `lb` lot (`crop-animal-expansion.ts:332-354`; `animal-enterprises.ts:149-188`). `sell_fish` is registered in the `markets` domain (`crop-animal-expansion.ts:496-515`) and sells `productId: 'fish'` lots created by `harvest_fish_pond` (`:514-618`).
- `get_profit_levers` publishes these tools as prerequisites (`src/farmbench/tools/registry/profit-levers.ts:17`), and the aquaculture chain lists the exact tool sequence (`src/farmbench/engine/lifecycle-chains.ts:327-348`). [[lat.md/tool-catalog#Info, compliance, and systems]]

## What is broken or missing for an AI agent

- **Fish is not a catalog product.** No `fish` entry exists in `src/farmbench/catalog/data/products/livestock.json` or anywhere under `src/farmbench/catalog/data/**/*.json`. `sellLivestockProduct` rejects an unknown/non-livestock product with `UNKNOWN_ID` (`registry-livestock-sales.ts:169-174`), so `sell_product product=fish` cannot work; the agent must discover the separate `sell_fish` tool. [[lat.md/agent-readiness]] records fish price/catalog data as an explicitly open external-data item.
- **Fish pricing bypasses the catalog/market quote entirely.** `harvestFishPond` values a lot from `FISH_CENTS_PER_LB` (180) times `FISH_GRADE_MULTIPLIER` (`animal-enterprises.ts:31-36,558-560`) and `sellFish` reuses that lot book value per pound (`:705`); `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-192`), used by the crop channels at `markets.ts:440`, `logistics.ts:728`, `market-channels.ts:523` and `markets-specialty.ts:744`, is never applied to fish.
- **Graded-carcass reachability is species-gated.** Only `feedlot` (and the `beef_cow_calf` alias in `speciesIdsForLivestockProduct`) reaches `graded-carcass` (`:54-62,85-98`); a sheep or swine carcass is routed to `lamb`/`pork`, so a feedlot-specific grade path is required for the carcass leg of this persona.
- No catalog grade labels for wool/carcass exist: the engine writes literal `'A'` (`animal-enterprises.ts:183`, `animal-care.ts:960`) rather than resolving a catalog grading domain. [[lat.md/catalog-domains]]

## How to fix

- Add a catalogued `fish` livestock product with a provisional base price and a `price_index` or provisional source, then let `sell_product` accept fish alongside the dedicated `sell_fish` tool; this makes fish price observable and catalog-controlled like wool and carcass.
- Route fish lot pricing through `settledLotPriceCents` (or publish `FISH_CENTS_PER_LB` in the catalog and read it there) so fish is not silently priced by a source constant outside the catalog contract.
- Publish the per-species product map and its grade vocabulary through `get_product_catalog`/`get_fish_pond_status` so an agent can plan the sheep→wool and feedlot→carcass routes without reading source.
- Add a discovery test asserting every product named in the wool/fish/carcass docs is either a catalog product or has a registered dedicated sale tool.

## Evidence

Source-verified: `catalog/data/products/livestock.json:83-97,147-161`; `registry-livestock-sales.ts:61-98,169-174`; `registry/markets.ts:1033,1117-1119`; `registry/market-channels.ts:378`; `animal-enterprises.ts:31-36,54-62,149-188,558-560`; `animal-care.ts:794-801,930-977`; `crop-animal-expansion.ts:332-354,496-515,514-618`; `market-sale-paths.ts:109-192`; `settledLotPriceCents` callers `markets.ts:440`, `logistics.ts:728`, `market-channels.ts:523`, `markets-specialty.ts:744`. The seed-1 probe failed before producing observations; see folder README.
