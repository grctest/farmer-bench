# Stage 3: Bids

Does `auctionBidsFromPrice` generate sealed bids with live callers the auction tool uses?

## Design intent

lat.md/events-markets#Events: sealed bids derived from seed and market price.

## Source-verified evidence

- `auctionBidsFromPrice` (`src/farmbench/engine/livestock-processing.ts:894-906`) has a live caller in `quotes.ts:37,533` (the quote/advice path).
- The live auction tool calls `auctionBidsForState` (`livestock-processing.ts:907`, `registry-livestock-depth.ts:25,366`) with `seedDraws` from `uniform(...)` keyed by seed/day/phase/herd (`:334-348`).
- So the auction settles from the state-derived ladder, not from `auctionBidsFromPrice` directly; caller `bidSpreadFraction` is ignored (`:359-365`).

## Verdict

WORKS — bids are seeded and consumed; the specifically cited helper is only used by quotes.

## Finding (LOW)

`auctionBidsFromPrice` is not the bid source of the live auction tool; `auctionBidsForState` is.

**Evidence:** quotes.ts:533 vs registry-livestock-depth.ts:366; livestock-processing.ts:894,907

**Fix:** Document `auctionBidsForState` as the live authority or make `auctionBidsForState` delegate to `auctionBidsFromPrice` so there is one bid generator.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
