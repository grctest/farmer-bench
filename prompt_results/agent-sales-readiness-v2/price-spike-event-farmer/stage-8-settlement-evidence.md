# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the bumped price actually landing in cash, receivables, NAV or buyer standing, or is the event cosmetic?

## Verdict

**Structurally real, not runtime-proven.** The bumped quote is the settlement quote, so a sale inside the spike realizes the bump in cash and NAV; no fixed-seed run was executed, so the realized amount is not claimed. The mechanic is not cosmetic.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Bump reaches the sale price | `market-system.ts` overlay -> `state.market.pricesCents` -> `spotQuoteForLot` | source-verified | Pass |
| Cash posts on sale | `sellSpotLot` ledger path | source-verified | Pass |
| NAV sees inventory at the bumped quote | `scoring.ts#computeNav` reads market prices | source-verified | Pass |
| Buyer standing moves on sale | `recordSaleReputation` | source-verified | Pass (not spike-specific) |
| Not notice-only | The price is consumed by settlement, not just announced | source-verified | Pass |
| History integrity | Overlaid prices are recorded as the realized close | source-verified | **Gap - F04-5** |
| Fixed-seed realized proceeds | Requires a dispatcher run | not re-probed | Not verified |

## Trace

A sale inside the spike window settles `quantity x bumpedQuote` through the ordinary ledger, so the value lands in cash and the remaining inventory marks at the bumped quote in NAV. The event's economic effect is therefore real, bounded (+32% today), and temporary. The evidence caveats are that the overlay is not persisted as a close and is written into the close history used for forecast calibration, and that the end notice overstates the reversion.

## Findings

- **F04-2 (Medium)**, **F04-5 (Low)**, **PS-04 (Low)**.

See [findings-and-fixes.md](./findings-and-fixes.md).
