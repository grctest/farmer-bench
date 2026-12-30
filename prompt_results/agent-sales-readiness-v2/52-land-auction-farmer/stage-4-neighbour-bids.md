# Stage 4 — Neighbour bids

## Scope

`neighbourAuctionBids`: are bids deterministic under `--seed 1` and consumed by
clearing?

## Source chain

- `neighbourAuctionBids` (`src/farmbench/engine/lease-engine.ts`, line 861)
  filters neighbours to `kind === undefined || kind === 'farm'`, then prices
  each with `standingFactor × distanceFactor × appetite × cycleFactor ×
  incrementFactor`, where the only hash is `stableUnitInterval(neighbour.id)`
  (Fowler–Noll–Vo). It is deliberately **seed-independent**, as documented in
  `lat.md/land-water.md`.
- Live callers: `get_land_auctions` (`land-auctions.ts` line 234),
  `settleLeaseAuction` (`lease-engine.ts` line 954, called from
  `land-auctions.ts` line 497), and `observe-views.ts` line 2223.
- Clearing uses the list: `settleLeaseAuction` returns `OUTBID` when
  `agentBid < topNeighbourBidCentsPerAcre`.
- The two catalog farm neighbours are `neighbour-hansen` (distance 0.8 km,
  standing 50) and `neighbour-orchard` (1.2 km, standing 50); the other five
  neighbors are non-farm (beekeeper, water_body, town, food_bank, coop) and are
  filtered out.

## Runtime evidence (seed 1)

Probes: `probes/probe-land-auction.seed1.ts` (`neighbourBids`),
`probes/probe-clearing-settlement.seed1.ts` (`rentWin`, `repeatDeterminism`),
`probes/probe-rejections.seed1.ts` (`rentOutbid`).

| Check | Result |
|---|---|
| Two consecutive `neighbourAuctionBids` calls | byte-identical (`determinismIdentical: true`) |
| Bids at reserve 24,500, cycle 1.0, increment 3% | `neighbour-hansen` 26,563; `neighbour-orchard` 24,860 |
| Bid 25,000 against those bids | `AUCTION_OUTBID`, `BID_OUTBID_BY_NEIGHBOUR`, `suggestedBidCents: 26563`, no state mutation |
| Bid 27,000 | `WON`, `topNeighbourBidCentsPerAcre: 26563`, `clearingBidCentsPerAcre: 27000` |
| Repeat the same bid in a fresh seed-1 session | identical response and identical cash |

## What works

- Bids are deterministic, reproducible and consumed by clearing; the winner
  must beat the top neighbour, and the rejection names the exact suggested
  counter-bid.
- Non-farm neighbours are excluded, so a town or water body cannot be "outbid".
- The top neighbour and bid count are published on the listing and in the
  observation projection.

## What is broken or missing for an AI agent

- **Low — "sealed-bid" is not sealed.** The floor to win is exactly
  `topNeighbourBidCentsPerAcre`, published before the bid. Combined with
  first-price clearing (`clearingBidCentsPerAcre = max(agentBid, top)`), the
  optimal bid is fully computable; there is no bidding uncertainty. The
  mechanic works, but the readout telegraphs the opponent.
- **Low — bids scale with the reserve, not with parcel value.** Because the
  reserve is clamped (Stage 3), the neighbour bids for three different rent
  parcels are identical (26,563), so there is no soil-driven competition.
- **Low — the neighbour bid is rounded and compared without a unit check** on
  sale lots; `settleLeaseAuction` is handed total cents in the
  `*PerAcre` parameters (see Stage 5), so the "per acre" name on the returned
  neighbour bid is not a per-acre figure for sale lots.

## How to fix

- Either rename/document the readout as an open (not sealed) auction, or hide
  `topNeighbourBidCentsPerAcre` until settlement while keeping
  `winAtCentsPerAcre` as a *range* so the agent can price a bid.
- Feed the engine (soil/cycle) reserve into `neighbourAuctionBids` so neighbour
  appetite tracks soil quality the same way the reserve should.
- Pass an explicit unit to `settleLeaseAuction` so the returned
  `topNeighbourBidCentsPerAcre` is labelled `topNeighbourBidCents` for sale
  lots.

