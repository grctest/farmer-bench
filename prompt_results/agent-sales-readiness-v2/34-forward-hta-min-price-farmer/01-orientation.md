# Stage 1 — Orientation

Question: do observation and market reads expose forward offers, all four variants and their fee
bands?

## What works

- **source-verified** The forward offer price is published in observation and quotes:
  `forwardPriceCents: forwardOfferPriceCents(spotPriceCents)` (`src/farmbench/tools/registry/observe.ts:1746`) and `offerCents: forwardOfferPriceCents(spotCents)` (`quotes.ts:749`), where the offer is spot × (1 + 450 bps) (`marketing-contracts.ts:135`, `:395-405`).
- **source-verified** `get_marketing_status`/`get_forward_offers` expose open contracts, and `get_specialty_terms`-style reads list the variants (`forward`, `deferred_pay`, `hta`, `basis`, `min_price`, `markets.ts:240-247`).
- **source-verified** The min-price fee band is disclosed: `minPriceFeeBps: MIN_PRICE_FEE_BPS` in the signing result and `appliedFloorCentsPerUnit` (`marketing-contracts.ts:711-715`); `FORWARD_TERM_BANDS` bounds the floor and basis.
- **source-verified** `contractPricingType(contract)` resolves `pricingVariant ?? type ?? 'forward'` (`markets.ts:248-252`), so a variant survives even when `type` stays `forward` for the invariant.

## What is missing for an agent

- **source-verified** There is no readout of a contract's settlement-day reference price or the projected value of each variant before signing; the agent must compute the spot/floor/spread outcomes itself.
- **source-verified** The fee bands (`CONTRACT_FEE_BANDS`) are not surfaced in the contract readout.

Fix: add a per-contract projected settlement (variant, reference, floor, basis, fee) to the marketing status read.
