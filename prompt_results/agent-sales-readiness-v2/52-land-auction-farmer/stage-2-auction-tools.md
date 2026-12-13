# Stage 2 - Auction tools

Question: call `landAuctionsToolEntries` and `get_land_auctions` through the dispatcher; is a bid/settle action also exposed?

## What works

- `landAuctionsToolEntries` (`src/farmbench/tools/registry/land-auctions.ts:128`) exposes:
  - `get_land_auctions` (order 106) - read-only lot/renegotiation view;
  - `bid_on_land_auction` (order 107) - the live bid + settle action;
  - `request_rent_renegotiation` (order 108) and `decide_rent_renegotiation` (order 109).
- `bid_on_land_auction` performs the whole clearing in one call: window check, parcel/held checks, reserve computation, neighbour clearing, and on a win the cash/parcel/lease/field mutation (`land-auctions.ts:306-681`).
- There is no separate "settle" action because settlement is immediate on the bid - that is a design choice, and the tool is reachable.
- The observation `auctions.landLots` gives the same open-lot ids.

## What is broken or missing

- No missing action: read, bid/settle and renegotiation are all exposed.
- A failed bid leaves no record, so the same lot can be bid again immediately (FB-52-02).

## Fix

See FB-52-02.
