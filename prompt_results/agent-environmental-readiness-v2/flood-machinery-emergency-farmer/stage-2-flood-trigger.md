# Stage 2 — Flood trigger

Question: does floodwater actually rise with weather?

## Design intent

`lat.md/weather.md` defines calibrated extreme precipitation and flooding.

## What works (source-verified + runtime-probed)

- `calibrated-weather.ts#CALIBRATED_EXTREMES` major_flood band 10–15 y (`:296-304`); catalog flood probability 0.08; `events-breadth.ts#EVENT_MAGNITUDES.flood` 0.65–1.25 (`:26`) — committed-artifact values.
- `events.ts:636-656` calls `applyFloodAssetExposure` on each night while a `flood` event is active and an incident is open, passing `eventSeverityMagnitude(activeFlood)`.

## What is broken / missing for an AI agent

- Damage severity comes from `eventSeverityMagnitude`, not the calibrated `EVENT_MAGNITUDES.flood` band, so the published magnitude does not directly drive the damage pct.

## How to fix

Use `eventMagnitude` for flood damage severity and publish the applied damage pct per night.
