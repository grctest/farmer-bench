# Stage 5 — Sealed-bid clearing

A winning bid changes real state: rent/renewal adds a lease, parcel and field; a sale debits land and cash and adds the parcel.

**Verified `[SV][RP]`.** `settleLeaseAuction` (`engine/lease-engine.ts:810-864+`) returns `won`, `reason`, `clearingBidCentsPerAcre`, `topNeighbourId` and all bids. On a rent win, `bid_on_land_auction` creates a lease, leased parcel and field (`land-auctions.ts:429-487`). On a sale win it computes closing costs, checks cash, posts a balanced land/cash ledger entry and adds the parcel (`:489-529+`). Seed-1 rent probe returned `won:true`, `leaseId`, `fieldId`, `bidSource:'first_price_sealed_bid'`.

**Fix.** None for state mutation.
