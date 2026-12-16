# Stage 7 — Public sale

**Question:** call the honey sale tool; confirm the engine-derived quote is used
and caller prices rejected.

## What the source shows

- `sell_product` → `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
- `honeyTradeBlocked` (`registry-apiary-harvest.ts`) and `apiarySaleBlocked`
  (`food-safety.ts`, withdrawal hold) run before cash.
- The base quote is the catalog honey price; grade, band multiplier and
  certification/welfare stages are state-derived.
- `PRODUCT_PRICE_ARGS` is ignored and echoed; a caller grade may only lower the
  state grade (`honeyStateGrade`).

## Verdict

**Works.** No caller price can settle; the holding gates are authoritative.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
`tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`.
