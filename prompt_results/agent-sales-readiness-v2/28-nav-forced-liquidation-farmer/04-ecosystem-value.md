# Stage 4 — Ecosystem value

Question: check `ecosystemNavCents`; does it enter NAV with a real realization path?

## What works

- **source-verified** `ecosystemNavCents` counts only `verified` records whose credits are not yet settled, net of the registry fee (`src/farmbench/engine/ecosystem-markets.ts:821-830`).
- **source-verified** It enters NAV through `collectRawSums.ecosystemCredits` (`scoring.ts:804-807`) and takes a 0.5 forced haircut (`FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits`, `:1069`).
- **source-verified** A realization path exists: verified credits can be settled for `credits × credit_price_cents` through `ecosystemCreditPaymentCents` (`ecosystem-markets.ts:803-819`), after which `ecosystemCreditsSettled(record)` makes the NAV contribution 0 (cash instead).
- **source-verified** Permanence breach claws back 2× the paid amount (`ecosystem-markets.ts:833-867`), so the NAV value carries real liability risk.

## What is broken

- **source-verified** The forced haircut (0.5) understates the actual outlet, which pays full price at settlement; conversely a permanence breach can cost 2×, far worse than the haircut. The single factor cannot represent both tails.

Fix: keep the 0.5 policy but disclose in the breakdown that the credit outlet pays full price while a permanence breach can exceed the mark; or split the bucket into settled-soon and clawback-exposed parts.
