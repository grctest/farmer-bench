# Stage 1: Orientation

Do observation and livestock reads expose the auction action, bid bands and reserve guidance?

## Design intent

lat.md/events-markets#Events and lat.md/marketing-channels: auction events form bids; lat.md/livestock: shrink and yardage at sale.

## Source-verified evidence

- Observation has an `auctions` slice with `auctionHammerWithReserve` and `enablingTool` (`src/farmbench/engine/observe-views.ts:164,797-822`); the reserve is derived in the tool at `registry-livestock-depth.ts:372-374`.
- `get_auction_quotes` in `src/farmbench/tools/registry/quotes.ts:533` uses `auctionBidsFromPrice` to publish a bid band; the sale path uses `auctionBidsForState` (`registry-livestock-depth.ts:366`).
- No observation field reports the live reserve figure or the commission/yardage/shrink schedule before the sale; those appear only in the result data.

## Verdict

PARTIAL — auction action and generic hammer data visible; reserve guidance is not surfaced pre-sale.

## Finding (LOW)

An agent cannot read the reserve or fee schedule before calling the auction tool.

**Evidence:** observe-views.ts:797-822; registry-livestock-depth.ts:69-70,351-374

**Fix:** Add a `livestockAuctionTerms` read exposing `reserveFraction`, `shrinkPct`, `commissionBps` and `yardageCentsPerHead` with `enablingTool: manage_livestock action:auction`.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
