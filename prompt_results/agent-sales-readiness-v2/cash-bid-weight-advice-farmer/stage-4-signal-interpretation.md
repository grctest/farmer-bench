# Stage 4 - Signal interpretation

Question: can the agent combine bid and advice into a concrete sell decision for a specific lot?

## Verdict

Partially functional. The agent can form a decision and execute a sale for a named lot, but the bid does not price that sale - `sell_spot` settles at the close - so the bid half of the signal cannot change the outcome.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Bid for a specific lot | `manage_markets action=bid` with `lotId` returns the lot quote, bid, spread and `enablingTool: 'sell_spot'` (`tools/registry/market-rhythm.ts:121-171`) | source-verified | Pass |
| Known lot required | `UNKNOWN_LOT` otherwise (124-130) | source-verified | Pass |
| Crop must match the lot | `VALIDATION_ERROR` with reason (136-150) | source-verified | Pass |
| Ornamental lots refused | `bushelOnlyLotBlock` (131-134) | source-verified | Pass |
| Concrete sale exists | `sell_spot` tool and engine settlement | source-verified | Pass |
| Sale pays the bid | `sell_spot` prices from the close (`markets-tool-sell-spot.ts` quote path), not `cashBidCents` | source-verified | **Gap - F03-1** |
| Weight advice actionable | Returns the class and, on sell, an enabling tool - but no settlement channel | source-verified | Partial (F03-2) |

## Trace

For a named lot the tool computes the authoritative quote via `spotQuoteForLot`, wraps it in the seeded bid noise, and reports the spread and `sell_spot` as the enabling tool. The agent can therefore compare bid and quote and decide, and it can execute the sale. What it cannot do is capture the bid: the sale settles at the quote, so a favorable bid is information about the close, not a price the agent can obtain. Weight advice likewise informs a processing decision without changing its price.

## Findings

- **F03-1 (High)** - bid not tradable.
- **F03-2 (Medium)** - weight advice not priced.
