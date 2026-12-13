# Stage 5 - Sealed-bid clearing

Question: `settleLeaseAuction` - is the winning bid posted to cash and the lease/parcel state changed?

## What works

- `settleLeaseAuction` (`src/farmbench/engine/lease-engine.ts:909-1000`) is pure and returns `won`, `reason` (`WON`/`BELOW_RESERVE`/`OUTBID`), reserve, agent bid, clearing bid, top neighbour and all bids.
- On a win the handler mutates real state (`src/farmbench/tools/registry/land-auctions.ts:480-681`):
  - **rent/renewal**: appends a `LeaseAgreement` (`createLeaseAgreement`, source `auction`), a leased parcel and a field, and records the lot `won`.
  - **sale**: requires cash >= bid + 2% closing costs (`INSUFFICIENT_FUNDS` with `borrow_operating_line` otherwise), posts a balanced `land` debit / `cash` credit, adds an owned parcel with `marketValueCents = min(catalog quote, total paid)` so a discounted reserve cannot mint NAV, adds a field, records the lot `won`.
- The lot record stores `currentBidCents` and `currentBidder` from the clearing result, and `lastAuctionDay/YearIndex`.
- First-price rule is explicit: `bidSource: 'first_price_sealed_bid'`; the winner pays its own bid, not the second-highest.

## What is broken or missing

- **The sealed bid is retriable and fully informed.** A losing bid writes nothing, and the failure payload spreads the whole `LeaseAuctionResult` including every neighbour bid (`land-auctions.ts:445-500`). Combined with the pre-bid preview in `get_land_auctions`, an agent can bid top+1 on the first try or retry until it wins. The auction is effectively open ascending, not sealed. See FB-52-02.
- **Unit mislabel:** for sale lots the handler passes total cents into `settleLeaseAuction`'s per-acre parameters, so `clearingBidCentsPerAcre`, `topNeighbourBidCentsPerAcre` and the stored `currentBidCents` are total cents for sale lots but per-acre for rent lots. See FB-52-03.

## Fix

See FB-52-02 and FB-52-03.
