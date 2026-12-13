# Stage 7 - Caller-price rejection

Question: is any caller-supplied bid price rejected in favour of the engine-derived quote?

## Verdict

Fully functional. The spot sale refuses caller price arguments, and a limit order's caller price is only a fill threshold while the fill settles at the engine quote.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Spot tool rejects price args | `markets-tool-sell-spot.ts:249-260` -> `INVALID_SALE` / `CALLER_PRICING_IGNORED` | source-verified | Pass |
| Engine refuses caller settlement price | `markets.ts#sellSpotLot:1015-1038` | source-verified | Pass |
| Limit price is a threshold | `settleLimitOrdersNight` fills at `quoteCents`, only if `quoteCents >= limitCents` (`market-system.ts:1735-1790`) | source-verified | Pass |
| Elevator settlement ignores caller price/basis/premium | `settle_elevator` echoes `ignoredArgs` | source-verified | Pass |
| Bid readout cannot be used as a price | `cashBidCents` has no settlement consumer | source-verified | Pass (advisory) |

## Trace

Every settlement entry re-derives the price from state. The spot tool rejects price-like arguments before dispatch; `sellSpotLot` overrides any caller price that is not state-derived; the limit executor compares the caller's limit against the engine quote but pays the quote; the elevator path ignores price, basis and premium. The bid is never a settlement input, so there is nothing to forge through it.

## Findings

None at this stage.
