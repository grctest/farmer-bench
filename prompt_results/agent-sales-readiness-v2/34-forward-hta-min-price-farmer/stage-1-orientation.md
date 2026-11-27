# Stage 1 — Orientation

**Status: works via contract reads, not a dedicated observation slice.**

`buildObservation` (`src/farmbench/engine/observe.ts:2280`) publishes `marketPositions` for futures/options (`engine/observe-views.ts:684-699`) but not an explicit forward-offer/variant slice. The agent can read contract state through `get_market_standing` (`tools/registry/market-channels.ts:311-330`, which shows `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales`) and through the sign/price tools' results. `signForwardContract` returns the stored contract with the resolved `type` and `pricingVariant`, `appliedBasisCentsPerUnit` or `appliedFloorCentsPerUnit` and `minPriceFeeBps` (`engine/marketing-contracts.ts:676-692`).

Live offers are engine-derived: `forwardOfferPriceCents` (`marketing-contracts.ts:382-395`) prices from the market spot plus `FORWARD_PREMIUM_BPS`; `signForwardContract` uses `marketPrice(market, crop) || input.basePriceCentsPerUnit` (`:520-523`), so a caller base price is only a no-market fallback.

**Finding (low, source-verified):** an agent cannot discover all four variants and their fee bands from `buildObservation`; it must know the tool schema and call `sign_marketing_contract`. Fix: add a `forwardOffers` slice to observation with `type`, `offerPriceCentsPerUnit`, `feeBps` and `enablingTool:'sign_marketing_contract'` for each eligible crop.

Live-caller chain: `signForwardContract` (`:398`) → tool result (`:676-692`) → `get_market_standing` (`market-channels.ts:311`). Source-verified, not runtime-probed.
