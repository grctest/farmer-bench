# Findings and fixes — land-auction farmer

**Evidence legend.** `[SV]` source-verified. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`, advanced to day 250 for auction windows). `[CA]` committed reference artifact. No live provider invoked.

## F-01 — MEDIUM (open): neighbour bids not observable before bidding
`[SV][RP]` `neighbourAuctionBids` (`engine/lease-engine.ts:743-792`) has only settlement callers (`settleLeaseAuction:823`; `land-auctions.ts:361` via settle). `get_land_auctions` publishes reserve guidance but no competitor bid; seed-1 agents learn the 9,072c top bid only after an `AUCTION_OUTBID`.
**Fix:** publish `expectedTopNeighbourBidCentsPerAcre` in `get_land_auctions` and the observation lot rows using `neighbourAuctionBids` as the read authority.

## F-02 — LOW (open): auction window not in the observation lot row
`[SV][RP]` `get_land_auctions` publishes `daysUntilClose` but day-1 probes still required a call to learn `opensDay`/`closesDay` (`AUCTION_NOT_OPEN` data). 
**Fix:** include `opensDay`/`closesDay` in the observation lot slice.

## Now fixed (not counted as open)
- `bid_on_land_auction` is exposed and settles; stale "read tool only / no live settle route" finding is **fixed** (`tools/registry/land-auctions.ts:234`, `tools/registry.ts:59,198`).
- `leaseAuctionReserveCentsPerAcre` is a live reserve gate (seed-1 below-reserve rejection).
- `neighbourAuctionBids` feeds `settleLeaseAuction` and is deterministic (seed-1 outbid at 9,072c).
- Caller price keys ignored and echoed (`ignoredArgs:['priceCents']`).
- Reserve failure and outbid are explicit with no state mutation.

## Runtime status
F-01/F-02 `[RP]` executed with local Bun 1.4.5 on `seed:'1'` (clock advanced to day 250); `[CA]` lens delta is a proxy transform (stage 8).
