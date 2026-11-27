# Stage 5 — Sealed-bid clearing

Clearing is real: a rent win adds a lease, leased parcel and plantable field; a sale win posts a balanced land/cash ledger with closing costs and a catalog-derived market value. There is no standing effect on a win, and the price paid is the agent's own first-price bid rather than the computed clearing bid.

## What works

- `settleLeaseAuction` (`src/farmbench/engine/lease-engine.ts:705-770`) gates `WON`/`BELOW_RESERVE`/`OUTBID` from reserve, agent bid and neighbour bids; it is called by the bid handler at `src/farmbench/tools/registry/land-auctions.ts:352-358`. [[lat.md/events-markets#Markets and prices]]
- Rent/renewal win: `createLeaseAgreement` with `source: 'auction'` and `annualRentCentsPerAcre: bidCents`, plus a leased parcel and field, plus a `won` lot record (`:414-472`).
- Sale win: `priceCents = bidCents`, `parcelClosingCostsCents` debited, total debited to `land` and credited to `cash`, `marketValueCents` from `parcelSaleQuoteCents` of the catalog price (`:474-508`), and a `won` lot record (`:531-540`).
- `currentBidCents`/`currentBidder` record the clearing outcome (`clearingBidCentsPerAcre`, top neighbour) in lot state (`:359-379`).

## What is broken or missing for an AI agent

- **F-01:** the sale-lot reserve is flat catalog, so a soil/cycle-derived bid cannot change whether a sale clears.
- **F-05:** the handler pays `bidCents`, not `auction.clearingBidCentsPerAcre`; because `clearingBid = max(agent, top)` and a win requires `agent >= top`, these coincide on a win — but the first-price policy is only visible in result data (`bidSource`), not in the tool description.
- **F-06:** no `adjustReputation` call on a win, so buyer/landlord standing is unchanged; a second rent path in `community.ts` diverges from `renegotiateLeaseRent` (`land-auctions.ts:606-614`).
- No runtime scenario proves any of this settlement (F-04).

## How to fix

1. Make the engine reserve authoritative for sale lots and publish the clearing policy in the tool description.
2. Call `adjustReputation` on wins and converge the two rent renegotiation paths.
3. Add a fixed-seed auction driver and baseline deltas for cash, lease count, parcel count and standing.

## Evidence

`src/farmbench/engine/lease-engine.ts:705-770`; `src/farmbench/tools/registry/land-auctions.ts:352-358,359-472,474-560`; `src/farmbench/engine/parcel-transfers.ts:28-33,80-89`; `src/farmbench/runner/scripted.ts:45-58`. [[lat.md/land-water#Leases]] Probe unavailable (EIO), see F-09.
