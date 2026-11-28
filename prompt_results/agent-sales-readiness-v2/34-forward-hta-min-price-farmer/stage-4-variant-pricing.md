# Stage 4 — Variant pricing

Design intent: `events-markets#Contracts and futures` expects locked/spot/spread/floor outcomes from the signed variant.

**Status: variant logic is live; the HTA lock is re-graded at delivery. (source-verified)**

`priceHtaContract` (`src/farmbench/engine/marketing-contracts.ts:700-751`) is live via `price_hta` (`tools/registry/markets.ts:503`): it finds an open HTA contract through `contractPricingType` (`:713`), locks `priceCentsPerUnit` to the current spot and sets `htaPriced:true` (`:733-750`). `contractPricingType` (`engine/markets.ts:142-146`) returns `pricingVariant ?? type ?? 'forward'`, matching the stored variant (`:635-642`); settlement reads it at `:1028` and picks the base (`:1029-1036`): unpriced HTA → delivery spot, basis → plus basis, min-price → `max(floor, spot)`, plain/locked HTA → contract price.

**Finding (medium, source-verified):** even a priced HTA is passed through `qualityAdjustedPriceCents(reputationBasePrice, lot.grade)` at `:1142-1145`, with shrink/drying at `:1093-1141`, before `sellSpotLot`. The lock fixes the reference price, not the net ticket, and `price_hta` does not advertise this. Fix: echo `deliveryGradeAdjustmentApplies:true` and the canonical grade-discount table in the `price_hta` result.

Live chain: `price_hta` (`markets.ts:503`) → `priceHtaContract` (`marketing-contracts.ts:700`) → `htaPriced` → settlement (`:1030-1031`) → `qualityAdjustedPriceCents` (`:1142`).
