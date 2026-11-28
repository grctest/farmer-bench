# Stage 3 — Basis rejection

Design intent: a caller-supplied basis must not change the payable price.

**Status: caller basis never reaches settlement; engine basis is state-derived. (source-verified)**

`settle_elevator` reads `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu` from arguments (`src/farmbench/tools/registry/logistics.ts:1466-1468`) but never uses them for `marketPriceCents`, which is `realized.realizedPriceCentsPerBu` (`:1469`). They are echoed only in `ignoredArgs` (`:1951-1956`). The payable price is `destinationRealizedPriceCents(rawMarketQuote, ranked, dest, quantity)` (`:1451-1457`), folding in engine premium/basis.

Basis comes from `engineBuyerTermsOverrides` (`:322-344`), `deriveBuyerTerms` (`:354-383`, `BUYER_BASIS_CENTS_PER_STANDING_POINT = 2` at `:347`) and catalog `price_premium_pct`. The `overrides` parameter of `rankHaulDestinations` (`:441-450`) is not passed by any live caller, so an agent cannot inject a basis through it.

**Finding (low, source-verified):** caller basis/premium are silently reported in `ignoredArgs` rather than hard-rejected, unlike `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:187-199`). Fix: return `INVALID_SALE` when a settlement caller supplies any of the three keys while naming a lot. (Shared with prompt 30 F-03.)

Live chain: `settle_elevator` (`:1466-1469,1951`) → `destinationRealizedPriceCents` (`elevator.ts:1148`) ← `rankHaulDestinations` (`:435`).
