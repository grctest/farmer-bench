# Stage 2 — Flood trigger

Question: does floodwater actually rise with weather?

## What works

- **source-verified** `CALIBRATED_EXTREMES` declares `flood` with a return-interval band and
  the extreme pack is default-enabled; the events catalog gives flood an annual probability
  of 0.08 (about 1-in-12.5), so a flood is reachable in a 365-day run.
- **source-verified** `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES` publishes a
  per-family magnitude band and `eventMagnitude` derives the bounded magnitude used by
  damage; `eventSeverityMagnitude` maps low/medium/high to 0.4/0.7/1 with compound
  amplification.
- **source-verified** `applyFloodAssetExposure` prices exposure from the flood event's
  severity and from persisted drainage runoff (`floodRunoffExposureBonusPct`).

## Gaps

- The flood "trigger" is a catalog probability keyed on the events stream, not a rainfall
  accumulation: a soaking week without the event roll does not flood, and the event can fire
  in a dry spell. The agent's weather read cannot predict it.
- `flood` is not in `STORM_OUTAGE_EVENT_IDS`, so a flood never cuts grid power (only rain-driven
  drainage matters).

## Fix

- `src/farmbench/engine/events.ts#rollEvents`: gate the flood event on accumulated
  precipitation/soil saturation (or scale its probability by them) so the trigger is
  weather-coherent and partially forecastable.
