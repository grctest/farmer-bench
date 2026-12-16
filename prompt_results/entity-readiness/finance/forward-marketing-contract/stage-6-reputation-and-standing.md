# Stage 6 — Reputation and standing (forward contract)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Gate | Result |
|---|---|---|
| Sale standing | `recordBuyerSale` on full delivery | Pass |
| Shortfall standing | `marketSalePaths.counterpartyStanding[buyer] -= forwardDefaultOutcome(...).standingHit` | Pass |
| Default reputation | `#recordDefaultReputation(next, contract.buyer, netLossCents)` on the same event | **Gap (FWD-B)** |
| Blacklist | Buyer appears in `blacklistedBuyers` after default; appealable | Pass |
| Buyer default memory | `buyerDefaultKey(contract.id)` marker + receivable haircut at deferred payment | Pass |

Finding **FWD-B** (Medium): one seller shortfall applies two independent standing penalties to the same buyer (the `marketSalePaths` decrement and the `recordDefaultReputation` −25/−30 hit), and the reputation reason string says "forward contract defaulted" without saying who defaulted. Fix: choose one authority or document the two components as intended; make the reason explicit. Positive regression: one shortfall lowers standing by exactly the published total once. Negative: a full delivery leaves standing unchanged.
