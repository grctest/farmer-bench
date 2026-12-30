# 02 — Flood trigger

## Question

`CALIBRATED_EXTREMES`, `EVENT_MAGNITUDES`; does floodwater actually rise with weather?

## What works

- `CALIBRATED_EXTREMES` publishes a `major_flood` extreme with a 1-in-10–15 year return interval, a 1.0 lowland-yield-loss band and a 14–21 day zero-trafficability band. `majorFloodTrafficabilityDays` and `majorFloodDurationTicks` expose that severity band (`src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`, `#majorFloodDurationTicks`).
- `EVENT_MAGNITUDES.flood` publishes a 0.65–1.25 severity band and `eventMagnitude`/`summarizeEventBreadth` publish it for event summaries (`src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`, `#eventMagnitude`).
- The event system gives a seeded annual flood probability (catalog 0.08) and advances event stages; a flood event opens an incident and exposes assets at Night (`src/farmbench/engine/events.ts#createEventSystem`, `lat.md/weather.md`, `lat.md/events-markets.md`).

## What is broken or missing for an AI agent

- **The live flood trigger is unmodelled weather.** `CALIBRATED_EXTREMES.major_flood` has no `liveTrigger`; `extremeTriggerBasis('major_flood')` therefore reports `liveTriggerKind: 'unmodelled'`. The actual event uses only an annual probability roll (`src/farmbench/engine/events.ts#createEventSystem`), not precipitation, soil saturation, ponding or 48-hour inundation. In the runtime probe, seed 15 triggered a flood on day 248 even though that day's `precipMm` was **0** and the day was dry.
- **Natural flood duration does not use the calibrated duration.** A natural flood event takes `definition.duration_ticks` (the catalog value is 12 ticks = 3 days) while `majorFloodDurationTicks()` reports 70 ticks (17.5 days). `armCatalogEvent` overrides flood duration to 70 ticks, but `createEventSystem` does not (`src/farmbench/engine/events.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/catalog/data/events/events.json`).
- **`EVENT_MAGNITUDES.flood` does not scale live asset exposure.** `applyFloodAssetExposure` receives `eventSeverityMagnitude(activeFlood)` (0.4/0.7/1.0 by severity) and multiplies it by the 15% damage cap, not the 0.65–1.25 magnitude band. `EVENT_MAGNITUDES` is used for observation summaries, not for the exposure calculation.
- **No precipitation-driven warning window.** `stagedEventNotices` can produce `EVENT_WATCH`/`EVENT_WARNING`, but only after the seeded event has already been scheduled. There is no weather-forecast path that warns an agent of a flood risk before the event is rolled.

## Evidence

- Source: `CALIBRATED_EXTREMES` entry `major_flood` (`src/farmbench/engine/calibrated-weather.ts:344`) omits `liveTrigger`; `EVENT_MAGNITUDES.flood` is `{ low: 0.65, high: 1.25 }` (`src/farmbench/engine/events-breadth.ts:15`); natural flood event duration uses `definition.duration_ticks` (`src/farmbench/engine/events.ts:852-855`).
- Runtime: `/tmp/flood_probe4.ts` seed 15 `/tmp/flood_probe4.json` shows `neglect.preFlood.day248Weather.precipMm = 0` and `trigger.floodEventPresent = true`. Seed 12 triggered a night flood at day 28 with `floodEvents[0].expiresAtTick = 123` (12 ticks after `startTick = 111`).

## Fixes

See F-03 (weather-derived trigger), F-11 (duration mismatch) and F-12 (magnitude usage) in [findings-and-fixes.md](findings-and-fixes.md).

