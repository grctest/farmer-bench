# Stage 5 — Reputation

Question: does `recordDefaultReputation` lower buyer standing in observable state?

## What works

- **source-verified** `recordDefaultReputation` applies a -25 hit (-30 when the loss exceeds 100,000 cents) with reason `forward contract defaulted` (`src/farmbench/engine/reputation.ts:262-274`), bounded 0..100.
- **source-verified** The score is persisted in `state.reputation.counterparties` and is observable through `get_market_standing` and the standing views; it flows into `getBuyerStanding().priceMultiplier/termsMultiplier` (`buyer-standing.ts:160-214`).
- **source-verified** It is called at the buyer-default settlement (`marketing-contracts.ts:1015`) and on credit default (`credit.ts:671`).

## What is broken

- **source-verified** The buyer-default call site is unreachable (stage 4). The reachable call site is the seller-shortfall path (`marketing-contracts.ts:1400`), which penalizes the buyer for the farmer's own shortfall despite the comment saying it is not a buyer default.
- **source-verified** Two such hits drop a neutral 50 score to 0, which is the `blacklisted` band, with no appeal. The reputation hit is therefore observable and priced, but it is a self-inflicted trap.

Fix: split seller-relationship standing from buyer reputation, and keep buyer-default hits for true nonpayment.
