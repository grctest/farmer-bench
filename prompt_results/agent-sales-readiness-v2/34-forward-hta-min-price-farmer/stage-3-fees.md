# Stage 3 — Fees

**Status: fees are charged, not displayed only.**

`FORWARD_PREMIUM_BPS = 450` (`src/farmbench/engine/marketing-contracts.ts:129`) is applied by `forwardOfferPriceCents` (`:382-395`) at signing (`:539`). It is embedded in the locked contract price for plain forwards, so it is realised when `sellSpotLot` pays at settlement (`:1146-1157`) rather than posted as a separate signing line.

`MIN_PRICE_FEE_BPS = 150` (`:134`) is charged **at signing**: `perUnitFeeCents = min(minimumPricePremiumCentsPerBu() + minimumPriceServiceFeeCentsPerBu(), price × 150/10,000)`, `feeCents = max(1, round(quantity × perUnitFeeCents))` (`:598-605`), posted as a `marketing` debit / `cash` credit (`:613-621`) and reflected in `finance.cashCents` (`:622-629`). Insufficient cash returns `INSUFFICIENT_FUNDS` (`:606-612`). The applied value and `minPriceFeeBps` are echoed at `:686-690`.

Calibrated bands from `engine/calibrated-finance.ts:37-45` bound the premium/service components; `FORWARD_TERM_BANDS` (`:50-55`) bounds caller floors and basis.

**No finding for fee application.** One nuance for agents: the 450 bps forward premium is a price uplift, not a separate visible fee line; the result does not advertise it as a fee. Live-caller chain: `signForwardContract` (`:539,598-629`) → `postLedgerEntry` (`:613`) → `accountBalanceCents` (`:626`). Source-verified, not runtime-probed.
