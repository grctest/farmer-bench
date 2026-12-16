# Stage 6 — Product sale

**Question:** call `sellLivestockProduct`; confirm the engine-derived milk quote
is used and caller prices rejected.

## What the source shows

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  is the handler for `sell_product` (registered in
  `src/farmbench/tools/registry/markets.ts`, line ~902). It resolves the product
  and lots, applies the shared lot sale gates,
  computes the engine base quote (`livestockProductBaseQuoteCents`), prices
  through `settledLotPriceCents`, then applies component/SCC, dump and spoilage
  for milk.
- Caller price keys are listed in `PRODUCT_PRICE_ARGS` and ignored; a caller
  grade may only lower a state-derived grade, never upgrade.
- Milk lots must be sold with a matching unit, and the sold quantity is bounded
  by inventory.

## Verdict

**Works.** Tool exposed, engine quote authoritative, caller price rejected.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
