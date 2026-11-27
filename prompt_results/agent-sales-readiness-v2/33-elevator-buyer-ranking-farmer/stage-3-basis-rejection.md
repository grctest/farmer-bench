# Stage 3 — Basis rejection

**Status: caller basis never reaches settlement; engine basis is state-derived.**

`settle_elevator` reads `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu` from the argument object (`tools/registry/logistics.ts:1466-1468`) but never uses them to compute `marketPriceCents`, which is `realized.realizedPriceCentsPerBu` (`:1469`). They are echoed only in `ignoredArgs` (`:1951-1956`). The payable price is `destinationRealizedPriceCents(rawMarketQuote, ranked, dest, quantity)` (`:1451-1457`), which folds in the engine-derived premium/basis from `rankHaulDestinations`.

Basis inputs come from `engineBuyerTermsOverrides` (`logistics.ts:322-344`), `deriveBuyerTerms` (`:354-383`, `BUYER_BASIS_CENTS_PER_STANDING_POINT = 2` at `:347`) and catalog `price_premium_pct` (`:371-381`). The `overrides` parameter of `rankHaulDestinations` (`:441-450`) is never passed by any of its four live callers (`:798,950,1444`; `markets-tool-sell-spot.ts:247`), so an agent cannot inject a basis through them. `get_elevator_matrix` also ignores a caller `moisturePct` when the lot supplies one (`:840-843`).

**Finding (low, source-verified):** the caller basis/premium are silently reported in `ignoredArgs` rather than hard-rejected, unlike the spot tool's `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:187-199`). Fix: return `INVALID_SALE` when a settlement caller supplies any of the three price-like keys while naming the lot.

Live-caller chain: `settle_elevator` (`:1466-1469,1951`) → `destinationRealizedPriceCents` (`elevator.ts:1148`) ← `rankHaulDestinations` (`:435`). Source-verified, not runtime-probed.
