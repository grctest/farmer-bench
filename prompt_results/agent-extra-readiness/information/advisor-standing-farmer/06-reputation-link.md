# Stage 6 — Reputation link

Does standing feed a live price/trust effect analogous to `reputationPriceMultiplier`?

## What works

- `reputationPriceMultiplier` (`src/farmbench/engine/reputation.ts:106`) is a live settlement signal: consumed by `src/farmbench/engine/market-sale-paths.ts:237` to price a sale and by `src/farmbench/engine/buyer-standing.ts:64,112` for buyer/regulator terms. **[source-verified]**

## What is broken / missing

- That multiplier takes a **counterparty reputation score** (`score`), not the `StandingBand` from `standingRating`. No code path passes `standing.standing` into `reputationPriceMultiplier`, `reputationTermsMultiplier` or `buyerStanding`. **[source-verified]**
- `get_standing` publishes `standing` and `reputation` side by side (`observe.ts:1345-1350`) but without linking them; a band change therefore has no price/trust consequence. **[source-verified]**

## Fix

If standing is meant to be a trust signal, map `StandingBand` to a bounded score and feed it into the same `reputationPriceMultiplier` used by sale paths; otherwise document that the two bands are independent by design.
