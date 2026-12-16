# Stage 4 — Terms effect

Question: trace `reputationTermsMultiplier`; do better scores buy better contract terms?

## What works

- **source-verified** `reputationTermsMultiplier` is `0.9 + score/500` (neutral 50 = 1.0, span
  -10%..+10%) (`src/farmbench/engine/reputation.ts:109-112`).
- **source-verified** Live consumers:
  - elevator settlement price scaling (`src/farmbench/engine/elevator.ts:1316`),
  - vet consultation terms (`src/farmbench/engine/consultation.ts:601`),
  - credit pricing (`src/farmbench/engine/credit.ts:903` computes `(2 - termsMultiplier)` for a
    rate factor),
  - buyer standing (`src/farmbench/engine/buyer-standing.ts:203-207`).

## What is broken

- **source-verified** The multiplier is not applied at contract signing: `signForwardContract`
  reads the blacklist (`marketing-contracts.ts:486-488`) but not the score, so a trusted buyer and a
  watch-band buyer get identical forward terms. "Better scores buy better terms" is only true for
  the elevator/consultation/credit legs, not for forward contracts or HTA fees.

Fix: apply `reputationTermsMultiplier(getBuyerStanding(state, buyer).score)` to forward/HTA fee
bands or the offer price, and echo the applied factor.
