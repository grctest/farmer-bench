# Stage 6 — Livestock price aliases

Question: inspect `PRODUCT_PRICE_ARGS`; can a caller smuggle a price through a livestock sale alias
and bypass the quote?

## What works

- **source-verified** `PRODUCT_PRICE_ARGS` is the closed set
  `price, priceCents, price_cents, priceCentsPerUnit, pricePerUnit, unitPriceCents, pricePerKg,
  priceCentsPerKg, pricePerHead, priceCentsPerHead` (`registry-livestock-sales.ts:191-202`).
- **source-verified** `sellLivestockProduct` scans the incoming argument keys and, if any matches,
  returns `INVALID_SALE` with `field` and `reason: 'product price is catalog-controlled'` before any
  quote, herd mutation or ledger write (`registry-livestock-sales.ts:501-515`).
- **source-verified** The base quote is `livestockProductBaseQuoteCents(product)` from the catalog
  `base_price` (`registry-livestock-sales.ts:208-212`), fed to `settledLotPriceCents` with the
  persisted lot, so the caller cannot set a base.
- **source-verified** The same argument set is also declared in
  `src/farmbench/tools/input-schema-fallbacks.ts:746`, so the schema and the handler agree.

## What is broken

Nothing found. The aliases are a rejection list, not a bypass.

Residual risk: the rejection only covers exact key names; a differently spelled price key (`bid`,
`agreedPrice`) would not be rejected, but it also would not be read by the handler, so it cannot move settlement.
