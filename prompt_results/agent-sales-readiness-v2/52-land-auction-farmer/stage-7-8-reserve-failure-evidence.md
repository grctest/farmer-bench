# Stages 7-8 - Reserve failure and evidence

## Stage 7 - Reserve failure
Verify a bid below reserve fails explicitly and does not mutate state.

| Gate | Evidence | Class |
|---|---|---|
| Explicit failure | `AUCTION_BELOW_RESERVE`, `rejectionCode: 'BID_BELOW_ENGINE_RESERVE'`, `suggestedBidCents` (`land-auctions.ts:346-362`) | source-verified |
| Neighbour outbid | `AUCTION_OUTBID` with `BID_OUTBID_BY_NEIGHBOUR` (`land-auctions.ts:397-420`) | source-verified |
| Parcel/lease untouched | failure returns before any parcel/lease write (`land-auctions.ts:346-421`) | source-verified |
| State mutation | **partial**: `rejectedState` writes `lastAuctionYearIndex`/`lastAuctionDay` (`land-auctions.ts:338-345`) | source-verified |
| Cash untouched | no ledger post on failure | source-verified |

**Result: functional.** The bid is explicitly refused and no parcel, lease or
cash changes. The only mutation is the audit stamp (finding LA-4, Low).

## Stage 8 - Settlement and evidence
Does a fixed-seed 365-day year show value landing in cash, receivables, NAV or
buyer standing, or is it cosmetic?

| Channel | Evidence | Class |
|---|---|---|
| Cash | sale win posts cash credit (`land-auctions.ts:531-543`) | source-verified |
| NAV | parcel and field added to state, `marketValueCents` stamped (`land-auctions.ts:552-565`) | source-verified |
| Rent | lease + parcel + field created; rent obligation later (`land-auctions.ts:450-488`) | source-verified |
| Receivables | none at auction time | source-verified |
| Buyer standing | no reputation write in this path | source-verified |
| 365-day run | not run | not re-probed |

**Result: not cosmetic.** The auction changes real asset and cash state.
Runtime: **not re-probed**.
