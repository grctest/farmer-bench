# Stage 6 - Contract settlement

Question: check `settleDueForwardContracts`; does a defaulting buyer fail to pay?

## Evidence chain

- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (`marketing-contracts.ts:831`) runs from the market system each tick (`market-system.ts:551`).
- Blocked buyers: a contract whose buyer is blacklisted is skipped with a persisted `CONTRACT_BUYER_BLOCKED` notice naming the appeal tool (`marketing-contracts.ts:1096-1122`); no shortfall penalty is assessed on the blocked contract.
- Deliveries: priced at the standing-adjusted forward price (`:1137-1142`), lot-qualified by product, unit, lien and moisture (`:1150-1300`), with scale shrink, drying fees and a buyback penalty on shortfall (`:1300-1380`).
- Deferred-pay collection: `settleDueForwardContracts` pays due `deferred_pay` receivables in the Evening (`:840-930`). The buyer-default haircut only applies when the marker exists (`:849-854`, `:867-877`), and the marker has no writer (stage 5).
- Shortfall/default consequence: the contract is marked `defaulted`, a buyback payable posts, the crop sale is liened and the farm's standing with the buyer drops (`:1380-1445`).

## What works

A buyer on the blacklist does not settle - the contract stays overdue and the farm is told to appeal. The farm's own shortfall is fully priced (buyback payable, lien, standing hit). Successful deliveries pay the reputation-adjusted price and record a favourable sale.

## What is broken or missing

- **A defaulting buyer never fails to pay.** With no writer for `buyer_default:<contractId>`, every deferred-pay receivable is collected in full. Only a buyer already blacklisted is blocked, and that block is the farm being unable to deliver, not the buyer being unable to pay.
- A blocked contract stays `open` and overdue indefinitely; there is no cancellation, no reassignment to another buyer and no automatic penalty on the buyer.
- `recordBuyerSale` is skipped when there was a shortfall (`:1445-1447`), which is sensible, but there is no symmetric record when the buyer underpays (unreachable).

## Agent impact

The agent carries all contract risk: it can be blocked from delivering by a listed buyer and receives no buyer-default protection.

## Fix

- Add a seeded buyer non-payment event on deferred-pay contracts (published probability keyed to buyer standing) that writes the marker, applies the haircut, and moves the buyer's own standing.
- Allow a blocked/overdue contract to be cancelled or reassigned with a documented penalty to the buyer.
