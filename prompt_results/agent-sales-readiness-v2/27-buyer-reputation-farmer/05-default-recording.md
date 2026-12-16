# Stage 5 — Default recording

Question: call `recordDefaultReputation`; does a default mutate standing durably?

## What works

- **source-verified** `recordDefaultReputation` applies a 25-point hit (30 when the loss exceeds
  100,000 cents) to the counterparty score with reason `forward contract defaulted`
  (`src/farmbench/engine/reputation.ts:262-274`).
- **source-verified** It is called on the buyer-default path in `settleDueForwardContracts`
  (`src/farmbench/engine/marketing-contracts.ts:1015`) and on credit default consequences
  (`src/farmbench/engine/credit.ts:671`).
- **source-verified** The mutation is durable in `state.reputation.counterparties` and immediately
  changes `getBuyerStanding(...).priceMultiplier`/`termsMultiplier` (`buyer-standing.ts:160-214`).

## What is broken

- **source-verified** The seller-shortfall path also calls `recordDefaultReputation(next,
  contract.buyer, ...)` (`marketing-contracts.ts:1400`) and increments `defaults`, even though the
  comment two lines above says the shortfall "is not evidence that the buyer defaulted"
  (`marketing-contracts.ts:1376-1378`). The farmer's failure lowers the *buyer's* score, which then
  lowers the price the farmer gets from that buyer and can push the buyer into the blacklist band.

Fix: on a seller shortfall, adjust a seller-side relationship record (or leave reputation alone)
instead of recording a buyer default; keep `recordDefaultReputation` for true buyer non-payment.
