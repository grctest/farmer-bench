# Stage 3 — Sale probe

Attempting to sell the pledged asset through a market tool must be refused before any cash or inventory moves; this stage enumerates the live sale outlets and their guard call sites.

## Intent (docs)

`lat.md/marketing-channels.md#Ecosystem markets` describes market sales as settlement paths; `lat.md/finance.md#Lender covenants and collateral` says pledged assets cannot be sold until lien release is recorded.

## Source-verified sale outlets (all with live `lienSaleGuard` calls)

| Tool | File / guard site | Code on blocked sale |
|---|---|---|
| `sell_spot` | `tools/registry/markets-tool-sell-spot.ts:175` | `SALE_REQUIRES_LIEN_RELEASE` |
| `sell_product` | `tools/registry/markets.ts:562-572` | `SALE_REQUIRES_LIEN_RELEASE` + covenant marker |
| `sell_forage` | `tools/registry/markets.ts:742` | guard |
| `sell_direct` | `tools/registry/market-channels.ts:593` | guard |
| `sell_land` | `tools/registry/leases.ts:754-760` | guard + covenant marker |
| `sell_machine` | `tools/registry/machinery.ts:1519-1533` | `SALE_REQUIRES_LIEN_RELEASE`, enabling `release_lien` |
| machinery auctions | `tools/registry/machinery-auction.ts:164, 419` | guard |
| `sell_structure` | `tools/registry/structures.ts:174-180` | guard + covenant marker |
| `settle_elevator` | `tools/registry/logistics.ts:1370-1376` | guard + covenant marker |
| `sell_bulk_lot` | `tools/registry/manure.ts:80` | guard |
| `sell_fish` | `tools/registry/crop-animal-expansion.ts:608` | guard |
| `sell_perennial_fruit` | `tools/registry/perennial-blocks.ts:586` | guard |
| specialty sales | `tools/registry/markets-specialty.ts:979-985` | guard + covenant marker |
| power export | `tools/registry/diversification.ts#powerExportLienBlock:75-88` | guard on meter + each energy-site id |
| engine spot path | `engine/market-system.ts:1129-1136` | `lien` block with enabling tool |

The guard runs before pricing/ledger writes in each handler (e.g. `machinery.ts:1519` precedes the quote/settlement at `:1541-1549`; `markets.ts:140-143` precedes `sellSpotLot` at `:181`). This directly refutes the older audit's "sell_machine bypasses the guard" finding.

## Verdict

**Functional.** No source-verified sale outlet omits the guard. The only tool not guarded, `sell_power_export` (`diversification.ts:245`), is routed through `powerExportLienBlock`. Semantics of the marker written on a *blocked* sale are tracked as F3.
