# Stage 6 — Reputation link

Question: does standing feed a live price/trust effect analogous to `reputationPriceMultiplier`?

## What works

- Counterparty reputation is a live settlement signal: `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` is consumed by `src/farmbench/engine/market-sale-paths.ts` (line 631), `src/farmbench/engine/elevator.ts` (lines 896–977), and `src/farmbench/engine/buyer-standing.ts` (lines 119, 203) for priced sales, with terms multipliers used by options and lenders.

## What is broken or missing

- The farm `StandingBand` is not connected to any of it: no module reads `StandingBand` except `advisories.ts` and the two tool readouts. There is no standing-driven price, credit-rate or terms effect, unlike reputation (F3).

## Evidence

- Source-verified: grep for `standingRating|StandingBand` and `reputationPriceMultiplier` over `src/farmbench`.
