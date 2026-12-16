# Findings and fixes - `equipment_dealer`

## DEAL-A1 - Dealer advice is conflicted and least accurate of the paid-free sources (Medium)

- Evidence: `equipment_dealer` has accuracy 0.65 and bias 0.20 with `sellsRecommendation: true` (`src/farmbench/engine/info-network.ts:95-103`); the cheapest free source is also biased toward the sale.
- Fix: Mark the conflict in the advice result and pair every recommendation with the catalog machine specs it cites.
- Positive regression: A dealer recommendation names the conflicting interest and the spec.
- Negative regression: A non-dealer source is unaffected.
