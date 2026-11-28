# Stage 1 — Orientation

Design intent: `marketing-channels#Forward contracts and collections` requires the four variants and their fee bands to be discoverable before signing.

**Status: works via contract reads; partially resolved. (source-verified)**

`buildObservation` (`src/farmbench/engine/observe.ts`) publishes futures/options positions (`engine/observe-views.ts`) but no explicit forward-variant slice. However two agent-facing reads now cover most of the need: `get_market_offers` (`tools/registry/observe.ts:1549`) returns per-crop `spotPriceCents`, `forwardPriceCents`, buyer channels and `deliverySlotsByBuyer`; `get_contract_terms` (`tools/registry/quotes.ts:642`) exposes open contracts with `feeBands: contractFeeBandMenu()`, `spotCents`, `offerCents` and enabling tools. `signForwardContract` also returns the stored contract with `pricingVariant`, `appliedBasisCentsPerUnit`/`appliedFloorCentsPerUnit` and `minPriceFeeBps` (`engine/marketing-contracts.ts:676-692`). Live offers are engine-derived (`forwardOfferPriceCents` `:382-395`; `marketPrice || basePrice` `:520-523` means caller base is only a no-market fallback).

**Finding (low, source-verified; partially resolved):** `buildObservation` still has no `forwardOffers` slice; the agent must know the read tools. Fix: add a small `forwardOffers` observation slice with `type`, `offerPriceCentsPerUnit`, `feeBps` and `enablingTool:'sign_marketing_contract'`, citing the existing reads.

Live chain: `get_market_offers` (`observe.ts:1549`) / `get_contract_terms` (`quotes.ts:642`) → `signForwardContract` (`marketing-contracts.ts:398`).
