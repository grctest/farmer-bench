# Stage 3 — Fees

Design intent: `finance#Ledger` requires published premiums and min-price fees to be charged, not displayed only.

**Status: fees are charged. (source-verified)**

`FORWARD_PREMIUM_BPS = 450` (`src/farmbench/engine/marketing-contracts.ts:129`) is applied by `forwardOfferPriceCents` (`:382-395`) at signing (`:539`); for plain forwards it is embedded in the locked contract price and realised when `sellSpotLot` pays at settlement (`:1146-1157`), not posted as a separate signing line.

`MIN_PRICE_FEE_BPS = 150` (`:134`) is charged at signing: `perUnitFeeCents = min(minimumPricePremiumCentsPerBu() + minimumPriceServiceFeeCentsPerBu(), price × 150/10,000)`, `feeCents = max(1, round(quantity × perUnitFeeCents))` (`:598-605`), posted as `marketing` debit / `cash` credit (`:613-621`), reflected in `finance.cashCents` (`:622-629`), with `INSUFFICIENT_FUNDS` on short cash (`:606-612`). The applied value and `minPriceFeeBps` are echoed at `:686-690`. Calibrated bands bound the components (`engine/calibrated-finance.ts:37-60`).

**Finding (low, source-verified):** the 450 bps premium is a price uplift with no visible receipt line. Fix: add `forwardPremiumCents` to `forwardSettlementReceipt` (`:113-125,1352-1362`) for plain-forward deliveries.

Live chain: `signForwardContract` (`:539,598-629`) → `postLedgerEntry` (`:613`) → `accountBalanceCents` (`:626`).
