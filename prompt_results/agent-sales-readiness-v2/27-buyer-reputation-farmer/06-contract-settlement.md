# Stage 6 — Contract settlement

Question: check `settleDueForwardContracts`; does a defaulting buyer fail to pay?

## What works

- **source-verified** For a due deferred-payment contract, `settleDueForwardContracts` reads
  `buyerDefaultKey(contract.id)` from `programsState.applications`; on a default it books
  `haircutCents = round(receivable * BUYER_DEFAULT_HAIRCUT_PCT)`, pays `receivable - haircut`, posts a
  balanced ledger entry, schedules a delayed `collection` for the recoverable share, writes
  `NOTICE-BUYER-DEFAULT-<id>` and `NOTICE-BUYER-DEFAULT-WRITE_OFF-<id>`, and calls
  `recordDefaultReputation` (`marketing-contracts.ts:850-1016`).
- **source-verified** It also adds the buyer to `blacklistedBuyers` and cuts the
  `counterpartyStanding` by 25 (`marketing-contracts.ts:955-970`).
- **source-verified** `settleDueCollections` then pays the delayed collection at the evening phase (`marketing-contracts.ts:326-...`).

## What is broken

- **source-verified** The default gate depends on a marker in `programsState.applications`. Nothing
  in the ordinary public workflow writes `buyerDefaultKey` (only `clearBuyerDefaultMarkers` removes
  it). So the buyer-default haircut branch is only reachable if some other path writes that
  application marker; the blacklist/haircut cascade cannot be triggered by an ordinary deferred-pay
  contract. (This is the same seam prompt 35 targets.)

Fix: have the deferred-pay lifecycle write the marker on non-payment, or drive the default branch
from the persisted receivable age instead of an un-written marker.
