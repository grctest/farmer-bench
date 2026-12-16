# Stage 3 — Parameter rejection

Question: does the sale schema strip or reject a caller `priceCents` or quote field, with an error
naming the enabling tool?

## What works

- **source-verified** `IGNORED_SALE_PRICE_ARGS` is the closed list of price-like keys
  (`priceCents`, `price`, `price_cents`, `priceCentsPerUnit`, `price_per_unit`, `salePriceCents`,
  `valueCents`, `value_cents`, `lotValueCents`, `premiumCents`, `premiumCentsPerUnit`,
  `underlyingPriceCents`, `markCents`, `markValueCents`) at `src/farmbench/engine/markets.ts:221-236`.
- **source-verified** `sell_spot` echoes every supplied ignored key in `ignoredArgs`
  (`markets-tool-sell-spot.ts:106`, `:859`, `:952`), and `sellSpotLot` refuses to settle a caller price:
  `settlementPriceCents = effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived
  ? authoritativePriceCents : priceCentsPerUnit` (`markets.ts:1037-1041`).
- **source-verified** `sellSpotLot` throws `UNPRICED_CROP` when no authoritative quote exists, with
  the explicit message that a caller price cannot settle a sale (`markets.ts:1028-1032`).
- **source-verified** The livestock product sale rejects any `PRODUCT_PRICE_ARGS` key outright with
  `INVALID_SALE` and `reason: 'product price is catalog-controlled'`
  (`registry-livestock-sales.ts:501-515`).

## What is missing for an agent

- **source-verified** The spot tool ignores rather than rejects; an agent gets no error and may
  believe its mark influenced the price. The result's `ignoredArgs` is the only signal.

Fix: mirror the livestock product behavior (`INVALID_SALE` naming the price field) for nonzero spot
price args, while keeping the state-derived internal price path.
