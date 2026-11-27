# Stage 4 — Engine quote

The engine quote chain is real and single-source on the live path: the base comes from `counterpartySalePriceCents`, is graded/floored by `settledLotPriceCents` using the lot's settled value and quality index, and the resulting `effectivePrice` is what `sellSpotLot` pays. No caller value enters it.

## What works

- `counterpartySalePriceCents` (`engine/market-system.ts:890-902`) applies `reputationPriceMultiplier(state, score)` to a state-derived base; neutral reputation is exactly 1.0 (`reputation.ts:61-64`), so default runs are unchanged. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- `settledLotPriceCents` (`engine/market-sale-paths.ts:109-191`) prices from `valueCents`, `valueCentsPerUnit`, `settledValueFactor`, `qualityIndex`, `basePriceCentsPerUnit`, `grade`, `marketPriceCentsPerUnit` and `counterpartyScore`; the spot tool passes all of these from the chosen lot (`markets-tool-sell-spot.ts:398-431`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
- `effectivePrice = settledPricing.priceCentsPerUnit × (1 + certificationPremiumPct/100)` (`:432-438`) and is passed to `sellSpotLot` (`:476-496`).
- The result echoes `priceCentsPerUnit`, `effectivePriceCentsPerUnit`, `grade`, `grossRevenueCents`, `dryingFeeCents`, `revenueCents`, `frictionCents` and `netRevenueCents` (`:616-637`), enabling post-hoc reconciliation.

## What is broken or missing for an AI agent

- The authoritative chain is only run *inside* the mutating tool; no read tool exposes the same number beforehand (F-03). Observation's `netQuoteCentsPerUnit` uses a different formula (`observe-views.ts:327-335`), so the echoed price can contradict the pre-sale quote. (F-03)
- `sellSpotLot` itself does not re-derive the price; any caller passing a positive integer is honored (F-04). [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## How to fix

1. Extract a shared `spotQuoteForLot(state, lotId)` used by both `sell_spot` and a new `get_spot_quote` read tool.
2. Have observation call that function instead of duplicating a discount formula.
3. Add an adversarial test that attempts an inflated price through every `sellSpotLot` caller.

## Evidence

`market-system.ts:890-902`; `market-sale-paths.ts:109-191`; `markets-tool-sell-spot.ts:398-496,616-637`; `observe-views.ts:327-335`; `engine/markets.ts:567-610`. Probe unavailable (EIO).
