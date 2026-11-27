# Stage 2 — Flood trigger

Question: does floodwater actually rise with weather, and is its magnitude calibrated?

## Design intent

`lat.md/events-markets.md#Events` says catalog probabilities and calibrated return intervals are the authorities; `lat.md/weather.md#Climate regimes` lists `CALIBRATED_EXTREMES`.

## What works (source-verified)

- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` includes `major_flood` with trigger "over 48-hour inundation", 10–15 year return interval and `zeroTrafficabilityDays` 14–21 (`:296-304`). `extremeAnnualProbability` (`:360-368`) derives 1/12.5 ≈ 0.08.
- Catalog event `flood` has `annual_probability: 0.08` (`catalog/data/events/events.json`; `lat.md/events-markets.md#Events`), matching the calibrated midpoint. `createEventSystem` converts it to a per-tick probability (`events.ts:305-314`).
- `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES.flood = {low: 0.65, high: 1.25}` (`:26`) and `eventMagnitude` (`:56-67`) uses the midpoint 0.95, rounded and capped at `EVENT_MAGNITUDE_CEILING = 1.5`.
- `agronomy.ts:945-949` checks `isEventActive(state.events, 'flood', ticks)` and sets `trafficable = false` for the whole farm while a flood is active (`:966-970`), so flood truly stops fieldwork.

## What is broken / missing for an AI agent

- The calibrated id `major_flood` and event id `flood` are different strings with no published mapping in tools; `CAMPAIGN_STEP_EVENT_IDS` maps campaign `flood → flood` (`events.ts:277-287`) but nothing maps `major_flood` to a realised event. An agent reading `get_climate`'s extreme pack cannot tell which pack id produces a flood.
- `zeroTrafficabilityDays` from the calibrated band is not consumed by `agronomy.ts`; trafficability follows the event's `duration_ticks` instead, so the calibrated 14–21 day band is advisory.

## How to fix

- Export a published `EXTREME_TO_EVENT_ID` map and surface it through `get_climate`.
- Derive the flood event duration from the calibrated `zeroTrafficabilityDays` band for enabled extremes.
