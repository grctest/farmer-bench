# Stage 3 — Fees

Question: are `FORWARD_PREMIUM_BPS` and `MIN_PRICE_FEE_BPS` actually charged rather than displayed?

## What works

- **source-verified** `FORWARD_PREMIUM_BPS = 450` is applied to the spot price by `forwardOfferPriceCents` (`marketing-contracts.ts:395-405`), and that offer price is the contract price for `forward` contracts at signing (`:600-610`), so the premium is embedded in the contracted price paid at delivery.
- **source-verified** `MIN_PRICE_FEE_BPS = 150` is charged at signing: `perUnitFee = min(minimumPricePremium + serviceFee, price * 150/10_000)`, `feeCents = max(1, round(quantity * perUnitFee))`, refused on insufficient cash, then posted through the ledger (`marketing-contracts.ts:623-650`).
- **source-verified** The fee is echoed as `minPriceFeeBps` and the floor as `appliedFloorCentsPerUnit` (`:711-715`).

## What is broken

- **source-verified** For `hta`, `basis` and `deferred_pay`, no premium or fee is charged at signing; their economics are entirely in the delivery price. Only `forward` gets the 450 bps premium and only `min_price` pays the 150 bps fee, so "the premium is charged for every variant" is not true.
- **source-verified** `minimumPricePremiumCentsPerBu`/`minimumPriceServiceFeeCentsPerBu` are calibrated sums capped by the bps fee; when the cap binds, the fee is a pure bps charge.

Fix: document per-variant economics explicitly in the signing result (`feeChargedCents`, `premiumEmbeddedBps`).
