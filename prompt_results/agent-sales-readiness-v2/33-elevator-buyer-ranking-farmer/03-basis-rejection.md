# Stage 3 — Basis rejection

Question: is a caller-supplied basis ignored in favour of the engine quote, with a clear rejection?

## What works

- **source-verified** `rankHaulDestinations` derives terms from `engineBuyerTermsOverrides(state)` (persisted `marketSalePaths.buyerTermsOverrides`) and `deriveBuyerTerms(state, context, price)` (standing + catalog premium), merging any `overrides` argument last (`logistics.ts:454-458`).
- **source-verified** No tool call site passes caller overrides: the five live callers pass only state/context/crop/quantity/moisture (verified at `:834`, `:1036`, `:1573`, `markets-tool-sell-spot.ts:311`, `storage.ts:1963`), so a caller basis cannot reach the ranking.
- **source-verified** At settlement, `settle_elevator` echoes `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu` in `ignoredArgs` (`logistics.ts:2090-2100`), and `sell_spot` does the same for its price args.
- **source-verified** Basis is standing-driven: `BUYER_BASIS_CENTS_PER_STANDING_POINT = 2` over the neutral score (`logistics.ts:350-380`).

## What is broken

- **source-verified** The `overrides` parameter exists and is merged *after* engine terms (`logistics.ts:454-458`); any future caller could pass a caller basis. There is no provenance token or assertion preventing it.

Fix: remove the `overrides` parameter, or assert it is only ever passed from persisted engine state.
