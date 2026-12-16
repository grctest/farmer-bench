# Stage 3 — Bids

Question: does `auctionBidsFromPrice` generate sealed bids with live callers the auction tool uses?

## What works

- **source-verified** `auctionBidsAtSpread` builds three bidder bids as `price × (1 + (draw - 0.5) × spreadFraction)`, floored at 0 (`src/farmbench/engine/livestock-processing.ts:1156-1177`); draws come from the seeded `livestock` stream keyed by day/phase/herd (`registry-livestock-depth.ts:371-385`).
- **source-verified** The live auction tool calls `auctionBidsForState` (`:404-412`), which uses the standing-derived spread `auctionSpreadFractionForState` (bounded around `AUCTION_BID_SPREAD_FRACTION = 0.16`, `livestock-processing.ts:466-476`).
- **source-verified** `auctionBidsFromPrice` is a public wrapper with the fixed spread, used by the quote tool (`quotes.ts:592`) for a preview.

## What is broken

- **source-verified** `auctionBidsFromPrice` is not the live bid schedule: the auction uses `auctionBidsForState`. The prompt's named helper is only a preview, so a docs reader could believe the fixed 16% spread is what the ring uses.
- **source-verified** The bid draws are pure seed draws with no buyer identities beyond `buyer-a/b/c`; the winning buyer id is synthetic and does not map to a persisted counterparty, so no buyer standing is updated from an auction sale.

Fix: have the quote preview call `auctionBidsForState` and bind bidder ids to real counterparties.
