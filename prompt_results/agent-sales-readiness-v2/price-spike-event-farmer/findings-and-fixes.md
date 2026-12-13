# Findings and fixes - price-spike-event farmer

Ranked Critical / High / Medium / Low. All findings are source-verified; no runtime probes were run. Line numbers are from this checkout.

Summary: Critical 0 / High 0 / Medium 2 (F04-2, F04-3) / Low 2 (F04-5, PS-04).
Resolved in current source and not re-reported: **F04-1** (`price_spike` now has `duration_ticks: 4`, so an armed morning spike spans the evening `sell_spot` window, `events.json:31-39`) and **F04-4** (start/end notices are now emitted by `priceSpikeLifecycleNotices` on any phase, `market-system.ts:391-430`).

## F04-2

- **Severity: Medium**
- **Title: the spike is an unpersisted overlay that outlives the event**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/market-system.ts:500-520` (overlay on `pricesCents`, `spikeMultiplier` stamped, `basePricesCents` untouched) versus `src/farmbench/engine/markets.ts#stepMarketPrices:574-648` (evening-only, no event input).
- **Why it matters:** after the event expires the stepper is a no-op outside evening, so the bumped `pricesCents` survives while `spikeMultiplier` is 1 and the event readout says inactive. The visible state and the reported state disagree, and the bump can be sold into after the event is over.
- **Exact fix:** apply the spike inside the close computation (persist an `eventMultiplier`/`spikeAppliedUntilTick` on the close) or explicitly clear the overlay to `basePricesCents` on expiry; exclude overlaid closes from `recordMarketClose`.
- **Positive regression:** the quote equals the unshocked close on the first tick after expiry, and the readout flags agree with the price.
- **Negative regression:** while active, the quote still carries the bump and `basePricesCents` remains the pure mean-reverting path.

## F04-3

- **Severity: Medium**
- **Title: reachable spike magnitude (1.32x) never approaches the 1.5 ceiling and campaign severity is ignored**
- **Evidence class: source-verified**
- **Location:** `market-system.ts:484-499` (`eventMagnitude('price_spike','low') * severityMagnitude`), `events-breadth.ts:15-77` (band midpoint and ceiling), `events.ts:438-456` (`EVENT_SEVERITY_MAGNITUDE`).
- **Why it matters:** 0.8 x 0.4 = 0.32 gives a fixed 1.32x multiplier; the only way to raw 0.5 (the 1.5x ceiling) is unused. An armed campaign event's `rawSeverity`/`impactBandMidpoint` is not passed to `eventMagnitude`, so a severe staged spike prices the same as a mild one.
- **Exact fix:** pass the event's `rawSeverity`/`impactBandMidpoint` into `eventMagnitude` and take the maximum over active spikes (already done for severity), so the multiplier can approach the ceiling when warranted.
- **Positive regression:** a high-raw-severity spike yields a larger multiplier than a low one, both <= 1.5.
- **Negative regression:** the multiplier never exceeds `EVENT_MAGNITUDE_CEILING`.

## F04-5

- **Severity: Low**
- **Title: the spike overlay leaks into forecast-verification history**
- **Evidence class: source-verified**
- **Location:** `market-system.ts:515-520` calls `recordMarketClose(marketAfterEvent, ...)`; `markets.ts#recordMarketClose:79-96` copies the overlaid `pricesCents`; `marketing-plan.ts#cachedPriceResolver:127-151` reads that history.
- **Why it matters:** a transient overlay is stored as a realized close and used to score price forecasts, so calibration is measured against a price that never was the market close.
- **Exact fix:** record the unshocked close in history, or tag overlay records (e.g. `spikeApplied: true`) and exclude them from calibration.
- **Positive regression:** forecast error on the spike day uses the mean-reverting close.
- **Negative regression:** the current visible quote still includes the spike while active.

## PS-04

- **Severity: Low**
- **Title: `PRICE_SPIKE_END` notice claims prices return immediately**
- **Evidence class: source-verified**
- **Location:** `market-system.ts:391-430` (end notice message "prices return to the unshocked close").
- **Why it matters:** with F04-2 the bumped quote persists until the next evening recompute, so the notice is false at emission and an agent may plan on a reversion that has not happened.
- **Exact fix:** either clear the overlay on expiry (F04-2 fix) or word the notice as "the spike multiplier has ended; the quote reverts at the next evening close".
- **Positive regression:** the notice text matches the observed quote on the next tick.
- **Negative regression:** the notice is still emitted once per event id.
