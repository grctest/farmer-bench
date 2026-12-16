# Stage 7 - Reserve failure

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/land-auctions.ts` (404-422, 457-484), `src/farmbench/engine/lease-engine.ts#LeaseAuctionReason` (894).

## What works

- A bid below the gate returns `AUCTION_BELOW_RESERVE` with `rejectionCode: 'BID_BELOW_ENGINE_RESERVE'`, `reserveCents`, `suggestedBidCents`, the cycle index and `ignoredArgs`; `state` is returned unchanged.
- An outbid bid returns `AUCTION_OUTBID` with `BID_OUTBID_BY_NEIGHBOUR` and a suggested bid at or above the top neighbour.
- The lot is not stamped won, no lease, parcel or field is created, and no cash moves on either refusal.

## What is broken

Nothing: the failure is explicit, the state is untouched and the enabling information (suggested bid) is returned.

## Fix

None.
