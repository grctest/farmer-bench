# Stage 4 - Close update

Question: does `stepMarketPrices` apply the event bump to a new, persistent evening close?

## Verdict

Partially functional. `stepMarketPrices` has no event input at all; the bump is applied afterwards as an overlay on `pricesCents` while `basePricesCents` stays unshocked. The overlay survives past event expiry and is not a persisted close.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Stepper event input | `markets.ts#stepMarketPrices` (574-648) reads no events | source-verified | None |
| Evening-only step | Returns early outside evening (587) | source-verified | Pass |
| Writes the close | `pricesCents`, `basePricesCents`, `lastClose` together (642-647) | source-verified | Pass |
| Event overlay | `market-system.ts:500-513`: `pricesCents = basePrices * spikeMultiplier`, `spikeMultiplier` stamped; `basePricesCents` untouched | source-verified | Overlay |
| Overlay persisted | Stored in `state.market.pricesCents` (515-520) | source-verified | Pass |
| Overlay cleared at expiry | No: after expiry the multiplier is 1 and the stepper is a no-op outside evening, so the bumped `pricesCents` persists until the next evening recompute | source-verified | **Gap - F04-2** |
| State/observation agreement | `spikeMultiplier` is 1 and `active` is false while `pricesCents` is still bumped | source-verified | **Gap - F04-2** |
| Close history records | `recordMarketClose(marketAfterEvent, ...)` stores the overlaid prices | source-verified | **Gap - F04-5** |

## Trace

On the evening close the stepper advances the mean-reverting path and writes the unshocked close to both the visible and base prices. The market system then multiplies the visible prices by the spike multiplier and stamps it, leaving the base price pure. During the spike that is exactly the desired tradable bump. After the event expires, the next tick has multiplier 1 but the stepper only runs in the evening, so the visible prices stay bumped while the flags say the spike is over - a hidden-state mismatch that also feeds the recorded close history with a transient overlay.

## Findings

- **F04-2 (Medium)** - spike is an overlay, not a persisted close, and it outlives the event.
- **F04-5 (Low)** - overlay leaks into the recorded close history.
- **PS-04 (Low)** - the end notice claims prices return immediately (see stage 5).

See [findings-and-fixes.md](./findings-and-fixes.md).
