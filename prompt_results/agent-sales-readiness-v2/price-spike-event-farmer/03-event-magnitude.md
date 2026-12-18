# Stage 3 - Event magnitude: does `EVENT_MAGNITUDE_CEILING` bound a real bump, or a cosmetic one?

Design references: `lat.md/events-markets.md#Event magnitude and breadth` (the
layer "only transforms them into observable, bounded effects") and
`lat.md/events-markets.md#Events`.

## The numbers

- `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`:
  `price_spike: {low: 0.45, high: 1.15}`.
- `src/farmbench/engine/events-breadth.ts#eventMagnitude` with no
  `rawSeverity` uses the band midpoint `(0.45 + 1.15) / 2 = 0.8`, rounds and
  clamps to `EVENT_MAGNITUDE_CEILING`.
- `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDE_CEILING` is **1.5**.
- `src/farmbench/engine/events.ts#eventSeverityMagnitude` maps
  `low: 0.4, medium: 0.7, high: 1` (times compound factor, capped at 1).
- `src/farmbench/engine/market-system.ts#createMarketSystem` computes
  `rawMagnitude = eventMagnitude('price_spike','low') * severityMagnitude`
  and `spikeMultiplier = 1 + min(EVENT_MAGNITUDE_CEILING - 1, rawMagnitude)`.

For the default low-severity spike: `1 + min(0.5, 0.8 * 0.4) = 1.32`.
A high-severity spike (campaign step or compound factor) hits the ceiling:
`1 + 0.5 = 1.5`.

## What works

The ceiling is not cosmetic: 32% on a low spike and 50% at the cap is a
material move on a 460c corn close (607c / 690c). The probe observed exactly
`spike 1.32, base 462, price 610` on the evening close, and the sale of an
unbooked lot settled at 610c.

## What is broken or missing for an AI agent

1. **Two magnitude languages.** `get_events_summary` reports the event's
   `magnitude` as 0.8 (band midpoint, `summarizeEventBreadth` ->
   `eventMagnitude`), while the market applies 0.32 as a multiplier
   (`1.32x`). An agent that sizes its sale off the event summary overestimates
   the bump by 2.5x, and nothing in either payload explains the conversion.
2. **Double severity scaling.** The band already encodes severity
   (0.45 low to 1.15 high), but `createMarketSystem` takes the band midpoint and
   multiplies it by `eventSeverityMagnitude` again. A low spike gets 0.32
   instead of a value inside [0.45, 1.15], and `rawSeverity` persisted on
   campaign events is ignored by this call site even though `eventMagnitude`
   accepts it.
3. **The event summary does not state the applied multiplier.** Neither
   `get_events_summary` nor `marketEventReadout` exposes the live
   `spikeMultiplier`; only `get_market_prices`/`get_market_offers` do.

## How to fix

- Call `eventMagnitude('price_spike', event.severity, event.rawSeverity)` once
  and use it directly as the fractional bump (`1 + magnitude`) in
  `createMarketSystem`, removing the second `eventSeverityMagnitude`
  multiplication, or publish the conversion explicitly.
- Add `appliedMultiplier` (or at least `spikeMultiplier`) to `EventSummaryRow`
  and to `marketEventReadout` so the summary and the board tell one story.
- Add a unit probe pinning `spikeMultiplier` to the documented band for low,
  medium and high severity.
