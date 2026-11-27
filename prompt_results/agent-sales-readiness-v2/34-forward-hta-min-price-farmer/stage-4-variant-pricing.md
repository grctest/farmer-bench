# Stage 4 — Variant pricing

**Status: locked/spread/floor logic is live; the HTA lock is re-graded at delivery.**

`priceHtaContract` (`src/farmbench/engine/marketing-contracts.ts:700-751`) is live via the `price_hta` tool (`tools/registry/markets.ts:495,503`). It finds an open HTA contract via `contractPricingType` (`:713`), locks `priceCentsPerUnit` to the current market spot and sets `htaPriced:true` (`:733-750`).

`contractPricingType` (`engine/markets.ts:142-146`) returns `pricingVariant ?? type ?? 'forward'`, so it agrees with the signed variant stored at `marketing-contracts.ts:635-642`. Settlement reads it at `:1028` and picks the base price at `:1029-1036`: unpriced HTA uses delivery-day spot, basis adds `basisCentsPerUnit`, min-price takes `max(floor, spot)`, plain/locked HTA uses the contract price.

**Finding (medium, source-verified):** even a priced HTA is passed through `qualityAdjustedPriceCents(reputationBasePrice, lot.grade)` at `:1142-1145` before `sellSpotLot`, and delivery shrink/drying apply at `:1093-1141`. So the "locked" price is not the per-unit cash for a downgraded or wet lot — the lock only fixes the reference, not the realised proceeds. This is probably intended, but it is not advertised by `price_hta` (`:733-749`). Fix: echo `deliveryGradeAdjustmentApplies:true` and the canonical grade-discount table in the `price_hta` result, and document that HTA locks the reference price, not the net ticket.

Live-caller chain: `price_hta` (`markets.ts:503`) → `priceHtaContract` (`marketing-contracts.ts:700`) → `contract.htaPriced` → settlement (`:1030-1031`) → `qualityAdjustedPriceCents` (`:1142`). Source-verified, not runtime-probed.
