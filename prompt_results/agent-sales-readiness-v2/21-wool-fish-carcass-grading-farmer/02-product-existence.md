# Stage 2 - Product existence: catalogued and reachable by a public sale tool

## What the loop needs

Every documented product should be in the catalog and sellable; a documented-but-missing product is a finding.

## Source trace

| Product | Catalog row | Public sale tool |
| --- | --- | --- |
| `wool` | yes, `src/farmbench/catalog/data/products/livestock.json` (113 c/lb) | `sell_product` / `sell_direct` -> `sellLivestockProduct` (species mapping `wool` -> sheep) |
| `graded-carcass` | yes | `sell_product` and processor delivery (`markets.ts:1660-1667`) |
| `lamb` | yes | `sell_product`; live-head `manage_livestock sell` |
| `fish` | **no product row** | dedicated `sell_fish` (`crop-animal-expansion.ts:659-696`) |

Fish's price authority is the provisional register row `fish-cents-per-lb` read by `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice` (80-107); `lat.md/livestock-systems.md` documents the aquaculture cycle as provisional. `sell_fish` is documented as the sole fish outlet ("no catalog fish buyer lane exists").

## What works

Every documented product is reachable by a public tool. Fish is not orphaned.

## What is broken or missing

Fish has no product-catalog row, so it bypasses the standard product/grade/market pipeline and its provenance is one provisional register entry (F-21-05). That is acknowledged in code and docs but means fish cannot participate in generic outlets (donation, insurance, collateral) that key on product ids.

## Fix

Add a `fish` product row to the livestock product catalog (unit `lb`, provisional price) and route `sell_fish` through the shared cattle-product settlement, keeping its own grade table.
