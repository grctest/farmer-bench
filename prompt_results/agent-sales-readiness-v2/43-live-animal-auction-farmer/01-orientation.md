# Stage 1 - Orientation

Do observation and livestock reads expose the auction action, bid bands and
reserve guidance?

## What works

- `get_auction_quote` (`src/farmbench/tools/registry/quotes.ts:527-610`) is a
  read-only pre-listing estimate: a bid ladder from
  `auctionBidsFromPrice` (`:592`), the fee schedule (`:601`) and an
  `enablingTool` (`cull_livestock` for livestock, `:605`).
- The herd status read surfaces species, head, weight, welfare and the shared
  sale gates the auction action runs
  (`registry-livestock-depth.ts:277-320` through `livestockSaleGate`).
- Observation's auction slice is about machine and land auctions
  (`src/farmbench/engine/observe-views.ts:1067-1120`, `enablingTool:
  settle_machine_auction` / `bid_on_land_auction`), not live animals.

## What is broken or missing

- **The auction action is not advertised.** `manage_livestock`'s description
  lists dozens of actions but not `auction` (or `processor_delivery`,
  `processor_queue`) - `src/farmbench/tools/livestock/livestock.ts:99-105`.
  The action works by falling through to `manageLivestockDepth`
  (`src/farmbench/tools/livestock/registry-livestock.ts:416-419`) but an agent
  reading the tool contract would not discover it.
- **No reserve guidance.** The reserve is engine-computed at 85% of the
  welfare-adjusted base (`registry-livestock-depth.ts:89`, `420-422`) and is
  not returned before the sale; the quote read has no reserve field.
- **The quote is generic.** `get_auction_quote` prices livestock from
  `defaultCullPriceCentsPerHead` (`quotes.ts:585-590`), not the herd's
  welfare-, grade- and genetics-adjusted base used by the sale
  (`registry-livestock-depth.ts:395-418`), so the bid ladder can differ from
  the real auction.
- **No bid-band or buyer-interest read in observation** for live animals.

## How to fix

1. Add `auction`, `processor_delivery` and `processor_queue` to the
   `manage_livestock` action list.
2. Return `reserveCentsPerHead`, `baseCentsPerHead` and the applied spread in
   `get_auction_quote` for a `herdId`.
3. Make the quote use the same `auctionBookValueCentsPerHead` +
   `welfarePremiumMultiplier` + grade path as the sale.
