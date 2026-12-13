# Stage 7 - Settlement ticket: cash posting for hay and no phantom seed/byproduct revenue

## Intended

A hay sale should post cash once, and seed/byproducts should never mint revenue without a real lot and outlet.

## Source

- Hay: `sell_forage` -> `sellSpotLot(..., 'cash', ...)` (`markets.ts:846-860`) posts the cash sale for the consumed quantity; the response returns `priceCentsPerKg`, `revenueCents`, certification premium and `ignoredArgs`.
- Seed: every sale gate refuses seed lots (`byproductSaleGate`), so no cash can be minted from seed inventory.
- Byproducts: only real inventory lots settle, through `settledLotPriceCents` (`market-sale-paths.ts:474`), which refuses unsellable/unquoted crops to zero payable rather than turning a booked lot value into cash (`:595-610`).
- Caller price: `sell_forage` never uses caller price keys; `sellLivestockProduct` returns `INVALID_SALE` on `PRODUCT_PRICE_ARGS`.

## Assessment

Works: cash posts once per real lot, and there is no phantom seed revenue. No finding.

Runtime: not re-probed.
