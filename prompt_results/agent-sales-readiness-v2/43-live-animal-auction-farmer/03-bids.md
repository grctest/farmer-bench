# Stage 3 - Bids

Does `auctionBidsFromPrice` generate sealed bids with live callers the auction
tool uses?

## What works

- `auctionBidsFromPrice` (`src/farmbench/engine/livestock-processing.ts:1178-1192`)
  builds a three-bidder ladder from a price and seed draws at the published
  `AUCTION_BID_SPREAD_FRACTION` (`:44`, `:1160-1176`).
- It has a live caller: `get_auction_quote`
  (`src/farmbench/tools/registry/quotes.ts:592-597`), a read-only tool.
- The sale uses `auctionBidsForState` (`registry-livestock-depth.ts:414-418`),
  which applies the standing-derived spread
  (`auctionSpreadFractionForState`, `livestock-processing.ts:466-478`) to the
  same ladder.
- Bid draws are seeded deterministically from the run seed, day, year, phase and
  herd id (`registry-livestock-depth.ts:361-376`), so the ladder is replayable.

## What is broken or missing

- **The prompt's named helper is not the sale's bid generator.** The live
  auction calls `auctionBidsForState`, not `auctionBidsFromPrice`; the two
  differ in the spread authority. That is not a defect by itself, but the
  documentation should name the sale path.
- **Three fixed bidders, no buyer identity.** `auctionBidsAtSpread` defaults to
  `['buyer-a','buyer-b','buyer-c']` (`livestock-processing.ts:1134-1158`); no
  standing, demand or event interest influences bid count or level beyond the
  spread.
- **The winner is the highest bid with a tie-break by bidder id**
  (`livestock-processing.ts:727-733`), so the "sealed" part is only that the
  seller sees the ladder after the fact; there is no hidden information.
- **Bid ladder and reserve use different bases in the quote than in the sale**
  (see `01-orientation.md`).

## How to fix

1. Name `auctionBidsForState` as the sale authority in the docs.
2. Derive bidder count/levels from buyer demand or standing.
3. Use the herd-adjusted base in `get_auction_quote`.
