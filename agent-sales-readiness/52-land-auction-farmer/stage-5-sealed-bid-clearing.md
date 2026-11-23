# Stage 5 — Sealed-bid clearing

This is the strongest part of the loop: `settleLeaseAuction` is a real sealed-bid gate and `bid_on_land_auction` commits real state. A winning rent bid adds a lease agreement, a leased parcel and a field; a winning sale bid posts a balanced land/cash ledger entry, debits cash and adds an owned parcel whose market value feeds NAV. The main caveats are that clearing uses the caller's own bid as the price paid and that closing costs and buyer standing are not touched.

## What works

- `settleLeaseAuction` (`src/farmbench/engine/lease-engine.ts:705-770`) validates the bid, calls `neighbourAuctionBids`, computes the clearing bid as `max(agentBid, topNeighbourBid)` (`:729-732`), and returns one of `WON`, `BELOW_RESERVE` or `OUTBID` (`:690,733-769`). [[lat.md/land-water#Leases]]
- A rent/renewal win is a genuine multi-record mutation: `createLeaseAgreement` (`lease-engine.ts:62-95`; annual rent = acres × per-acre at `:79-80`) is appended to `state.leases.agreements`, a leased parcel and a new field are appended, and the lot is recorded `won` (`src/farmbench/tools/registry/land-auctions.ts:325-379`).
- A sale win is genuine settlement: cash is checked against `priceCents`, `postLedgerEntry` debits `land` and credits `cash`, `finance.cashCents` is recomputed from the ledger, and an owned parcel with `marketValueCents: priceCents` plus a field are appended (`land-auctions.ts:382-451`). `landMarketValueCents` sums owned parcels into NAV (`src/farmbench/engine/scoring.ts:744-755`). [[lat.md/simulation#Farm state and invariants]]
- Auction-created leases really collect rent: `leaseRentNight` calls `payableLeaseInstallmentCents` on days 1 and 215 (`src/farmbench/engine/finance/obligations-night.ts:280-309`), which delegates to `leaseRentDueToday` (`src/farmbench/engine/lease-engine.ts:250-260,230-243`). [[lat.md/land-water#Leases]]
- Expired, unbid lots are closed once by the finance-night pass with a `LAND_AUCTION_CLOSED` notice (`src/farmbench/engine/financial-lifecycle.ts:315-329`), using `closeExpiredLandAuctions` / `landAuctionLotExpired` (`lease-engine.ts:874-899`).

## What is broken or missing for an AI agent

- **First-price, not engine-quote clearing.** `priceCents = Math.round(bidCents)` for a sale and `annualRentCentsPerAcre: bidCents` for a rent (`land-auctions.ts:329,382`). The agent pays its own bid; the `clearingBidCentsPerAcre` it sees is just `max(agent, top neighbour)`, which equals its own bid whenever it wins. There is no second-price or quote-based settlement (stage 6).
- **No closing costs on auction purchases.** The sale branch posts only land/cash (`land-auctions.ts:393-405`); `parcelClosingCostsCents` (`src/farmbench/engine/parcel-transfers.ts:28`) is called only by `buy_land` (`src/farmbench/tools/registry/leases.ts:214`). Winning an auction is therefore strictly cheaper than the direct purchase path in [[lat.md/land-water#Parcels and ownership]].
- **No buyer-standing effect.** The bid tool never calls `adjustReputation` (contrast `request_rent_renegotiation` at `land-auctions.ts:520-533,562-568`), so a win changes neither landlord nor neighbour reputation even though neighbour standing feeds the competing bids.
- **No work-order binding, by design.** This is a direct action tool, not a `create_work_order` path, so there is no `activate_work_order` / `enablingTool` hand-off ([[lat.md/tool-domains#Work-order tools]]). An agent expecting the normal bind-or-queue semantics gets immediate settlement instead; the tool description should say so explicitly.

## How to fix

1. If true sealed-bid clearing is intended, settle at the engine clearing price (`auction.clearingBidCentsPerAcre`) rather than the caller's bid, or document first-price clearly in the tool description and accept that the "quote" is a floor only.
2. Post `parcelClosingCostsCents(priceCents)` in the sale branch (`land-auctions.ts:382-405`) so auction and `buy_land` acquisitions are priced consistently.
3. Call `adjustReputation(state, 'landlord', …, 'land auction won')` from both win branches so buyer standing becomes a scored, observable outcome.
4. Add a note in the `bid_on_land_auction` description that it is an immediate direct action, not a work order; no `activate_work_order` step follows.

## Evidence

Source-verified: `src/farmbench/engine/lease-engine.ts:62-95,230-260,705-770,874-899`; `src/farmbench/tools/registry/land-auctions.ts:325-451,520-568`; `src/farmbench/engine/scoring.ts:744-755`; `src/farmbench/engine/finance/obligations-night.ts:280-309`; `src/farmbench/engine/financial-lifecycle.ts:315-329`; `src/farmbench/engine/parcel-transfers.ts:28`; `src/farmbench/tools/registry/leases.ts:214`. Seed-1 driver probe confirmed no auction settlement in the reference year (stage 8); tool-level settlement is evidenced by source and `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:110-180`.
