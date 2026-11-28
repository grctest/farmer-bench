# Stage 4 — Neighbour bids

Neighbour bids are deterministic and consumed by clearing, but never published to the agent before the bid.

**Verified `[SV]`.** `neighbourAuctionBids` (`engine/lease-engine.ts:743-792`) derives each farm neighbour's bid from reserve, standing, distance, a stable hash of neighbour id ("appetite") and the commodity cycle, then sorts descending with a canonical id tie-break. `settleLeaseAuction` calls it at `:823` and uses `bids[0]` as the clearing competitor (`:831-864`). The bid tool feeds persisted neighbours at `land-auctions.ts:361-373`.

**Runtime `[RP]`.** At day 250 a 8,922c bid lost with `topNeighbourBidCentsPerAcre:9072` and `suggestedBidCents:9072`; the same figure is reproducible on replay because the appetite term is a stable hash and the cycle is engine-derived.

**Gap `[SV]`.** No read tool or observation slice calls `neighbourAuctionBids`; the agent must overbid blindly or learn the competitor after a loss.

**Fix.** Add a read-side neighbour-bid estimate as described in stage 1.
