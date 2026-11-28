# Stage 2 — Source table — advice-rumour-price-signal farmer

**Status: WORKS — the table carries real accuracy, bias, cost, lag and conflict flags.**

## What works
- `PUBLISHED_ADVICE_SOURCES` (`engine/info-network.ts:53-134`) publishes eight sources: neighbour 0.55/0.08, extension 0.78/0.02, crop consultant 0.86/0.12, vet 0.9/0.04, lender 0.72/0.15, dealer 0.65/0.2, market analyst 0.6/0.1, paid weather 0.82/0.01, each with `costCents`, `lagDays`, `ownerHours` and `sellsRecommendation`. (**source-verified**)
- `adviceBiasScore` (`:356-362`) caps `accuracy − bias` to 0..1; `adviceConflictDiscount` (`:364-368`) discounts input sellers to 0.9; `adviceQualityMultiplier` (`:370-...`) folds both. (**source-verified**)
- Design anchor: `lat.md/information-programs.md#Advice and rumours` explicitly lists the eight sources and band math. (**source-verified**)

## Broken / missing
- The table comment still labels accuracy/bias "provisional and unverified" (`info-network.ts:46-52`) and no calibration band consumes realized hit rates, so the published weights are not probe-backed. (**source-verified**)

## Fix
- Add a calibration band (source → realized hit-rate from delivered signals) and provisional-tag the values in the observation payload.

## Evidence
- `engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, `#adviceBiasScore`, `#adviceConflictDiscount`, `#adviceQualityMultiplier`.
