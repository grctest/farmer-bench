# Stage 5 — Cancel

Question: does `cancel_forward_contract` apply a spot buyback price and cancellation penalty?

## What works

- **source-verified** `cancel_forward_contract` (`advanced-systems.ts:1731`) resolves the spot price from market state, computes `contractCancelOutcome` (buyback = quantity × (spot + 15), contracted = quantity × contract price, fee = published cancellation fee), and refuses on insufficient cash when the net is a cost (`:1765-1785`).
- **source-verified** It posts the spread leg (cash in when the contract beat spot, cash out when spot beat the contract) and the fee leg separately, then marks the contract excused (`:1790-1860`).
- **source-verified** Caller fee overrides outside the band are ignored and disclosed.

## What is broken

- **source-verified** The buyback adder is the flat `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` (15), unlike the settlement shortfall which scales it by `(2 - termsMultiplier)` (`marketing-contracts.ts:1310-1320`). A low-standing buyer pays the same cancellation adder as a trusted one.
- **source-verified** The contract is marked excused but the crop is not delivered and the commitment is not re-offered, so cancelling is a pure financial close.

Fix: use the same standing-adjusted buyback price as settlement.
