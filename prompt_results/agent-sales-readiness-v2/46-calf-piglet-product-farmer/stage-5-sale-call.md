# Stage 5 — Sale call

`sell_product` enforces the catalog price boundary explicitly: forged prices are rejected before any other check.

**Verified `[SV][RP]`.** `sell_product` is registered in `tools/registry/markets.ts:655-659` and forwards normalized product aliases to `sellLivestockProduct` (`:771-777`). `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:175-185`) covers `price`, `priceCents`, `pricePerKg`, `priceCentsPerKg` and similar keys; `sellLivestockProduct` scans caller args at `:390-402` and returns `INVALID_SALE` with the offending `field` before catalog lookup. Seed-1 probe with `product:'piglet', price:1` returned `INVALID_SALE` / `field:'price'` / "product price is catalog-controlled".

**Ordering `[SV]`.** Price rejection precedes species mapping, lot lookup and gates, so a caller cannot use a forged price to learn anything about settlement state.

**Fix.** None for trust boundary; restore a piglet mapping so a legitimate sale can proceed past `:409`.
