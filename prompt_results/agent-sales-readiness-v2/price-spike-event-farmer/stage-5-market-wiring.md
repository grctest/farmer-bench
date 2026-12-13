# Stage 5 - Market wiring

Question: does `createMarketSystem` carry the event-adjusted close onto the live sale path?

## Verdict

Partially functional. The overlaid prices are written into farm state and every sale quotes that state, so the bump is live. The lifecycle notices are now phase-independent, but the end notice asserts an immediate reversion the code does not perform.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Overlay written into state | `market-system.ts:500-520` | source-verified | Pass |
| Sale reads the state | `markets.ts#spotQuoteForLot` uses `state.market.pricesCents` | source-verified | Pass |
| Start notice independent of phase | `priceSpikeLifecycleNotices` (391-430) runs every tick; `PRICE_SPIKE_START` when active | source-verified | Pass (F04-4 resolved) |
| End notice | `PRICE_SPIKE_END` after expiry when START exists | source-verified | Pass |
| End notice accuracy | Message says "prices return to the unshocked close", but the visible quote stays bumped until the next evening close | source-verified | **Gap - PS-04** |
| Bounded notices | `appendBoundedMarketNotices` with a 24/day cap and stable ids (524-528) | source-verified | Pass |
| Event readout | `marketEventReadout` start/end/daysRemaining | source-verified | Pass |

## Trace

The market system is the only place the spike meets prices: it reads the active spike windows, computes the multiplier, applies it over the unshocked base, and stores the result. Sales in any later phase read that open-market object, so an evening spike is still sellable the next morning (and, with the four-tick duration, through its own evening). Notices are keyed by event id so replay cannot duplicate them. The remaining defect is the END notice's claim: because the overlay persists until the next evening recompute, "prices return to the unshocked close" is false at the moment it is emitted.

## Findings

- **PS-04 (Low)** - `PRICE_SPIKE_END` message misstates the reversion timing.
- **F04-2 (Medium)** - the persistence itself is the underlying defect.

See [findings-and-fixes.md](./findings-and-fixes.md#ps-04).
