# Stage 7 — Reserve failure

Reserve failure and outbid are explicit, with no cash/parcel mutation on a loss.

**Verified `[SV][RP]`.** A bid below reserve returns `AUCTION_BELOW_RESERVE` with `rejectionCode:'BID_BELOW_ENGINE_RESERVE'`, `suggestedBidCents` and `ignoredArgs` (`land-auctions.ts:344-359`). A valid bid that loses to a neighbour returns `AUCTION_OUTBID` with `rejectionCode:'BID_OUTBID_BY_NEIGHBOUR'`, the top neighbour id/bid and the same suggestion (`:395-419`). Both branches return a state carrying only the auction stamp (`lastAuctionYearIndex`/`lastAuctionDay`, `:336-343`) — no lease, parcel, field or cash mutation. Seed-1 probes confirmed both codes and unchanged assets.

**Fix.** None.
