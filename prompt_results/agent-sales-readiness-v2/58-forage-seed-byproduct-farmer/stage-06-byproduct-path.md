# Stage 6 - Byproduct path: is there a live byproduct sale or a no-op?

## Intended

Livestock and crop byproducts should have a real outlet, or be explicitly unsellable with a recovery tool.

## Source

- Livestock products (`wool`, `honey`, `eggs`, `milk`, ...) settle through `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts:477+`), called by `sell_product` (`tools/registry/markets.ts:1049`) and the direct channel (`market-channels.ts:1018`). Price marks are refused with `INVALID_SALE` (`:519-531`); the catalog is the price authority.
- Generic lots pass `byproductSaleGate` (`diversified-enterprises.ts:304`), which blocks only seed and digestate; live callers are the Night fill (`market-system.ts:1551`), specialty settlement (`markets-specialty.ts:915`) and market channels (`market-channels.ts:475`).
- Straw is a real byproduct lot minted at small-grain harvest (`crop-completion-harvest.ts:1517-1557`), baled via a work order and sold through the lot gates.
- Manure byproducts settle through `sell_bulk_lot` (`tools/registry/manure.ts:930`).

## Assessment

Works: byproducts are not a no-op; they have live outlets and explicit refusals for the two that must not be sold. No finding.

Runtime: not re-probed.
