# Stage 7 - Caller-price rejection

Question: is a caller-supplied spike price rejected in favour of the engine quote?

## Verdict

Fully functional. No sale path accepts a caller spike price; the spike lives only in engine market state, and caller price arguments are refused.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Spot tool rejects price args | `markets-tool-sell-spot.ts:249-260` (`CALLER_PRICING_IGNORED`) | source-verified | Pass |
| Engine refuses caller settlement price | `markets.ts#sellSpotLot:1015-1038` | source-verified | Pass |
| Spike multiplier is engine-only | Written by `market-system.ts:512` from active events, never from a tool arg | source-verified | Pass |
| Elevator path | `settle_elevator` ignores caller price/basis/premium | source-verified | Pass |
| Event arming cannot set a price | `arm_disaster_campaign` accepts only event id/day, no magnitude | source-verified | Pass |

## Trace

The spike multiplier is derived inside the market system from the active event windows. The agent cannot pass a multiplier or a price: the spot tool rejects price-like arguments, `sellSpotLot` overrides non-state-derived caller prices, and the elevator settlement echoes and ignores them. Arming an event changes only its identity and start day, not its magnitude (which is itself a finding, F04-3, but on the under-pricing side).

## Findings

None at this stage.
