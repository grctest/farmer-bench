# Stage 2 - Flood trigger: does floodwater rise with weather?

## What works (source-verified)

- The `flood` catalog event exists with a non-zero annual probability, so the gate is reachable:
  `annual_probability: 0.08` (1-in-12.5, matching `lat.md/weather.md`), severity `high`,
  `duration_ticks: 12` (`src/farmbench/catalog/data/events/events.json`).
- `createEventSystem` rolls it per phase with a seeded draw and records a real `EventState`
  (`startTick`, `expiresAtTick`, severity, affected systems) in `state.events`
  (`src/farmbench/engine/events.ts#createEventSystem`).
- Magnitude breadth exists: `EVENT_MAGNITUDES.flood = { low: 0.65, high: 1.25 }`
  (`src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`), consumed by `eventMagnitude`.
- Agronomy reads the active flood (`isEventActive(state.events, 'flood', ...)`) for waterlogging,
  trafficability and loss factors (`src/farmbench/engine/agronomy.ts`), so an active flood has
  agronomic consequences beyond the incident.
- A deterministic arm path exists: the events tool can arm a catalog event on a future day
  (`armCatalogEvent`), and `armCatalogEvent` gives flood the calibrated
  `majorFloodDurationTicks` (17.5 days x 4 ticks) instead of the catalog 12 ticks.

## What is broken or missing

- **Flood is not precipitation-driven.** The trigger is `uniform(...) < tickProbability` from the
  annual probability; unlike heat dome and derecho there is no live weather gate
  (`liveHazardTriggersEnabled` checks only those two). A flood can fire in a dry week, and heavy
  rain alone never raises floodwater.
- **The declared extreme is unmodelled.** `major_flood` in `CALIBRATED_EXTREMES` declares
  "over 48-hour inundation", 1-in-10-15 years and 14-21 zero-trafficability days, but carries no
  `liveTrigger`, so `extremeTriggerBasis` reports kind `unmodelled`
  (`src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`).
- **Two durations for one event id.** The live catalog event is 12 ticks (3 days);
  `armCatalogEvent` uses `majorFloodDurationTicks` (70 ticks); the declared extreme says 14-21
  days. Consequence: a flood triggered naturally is 3 days, an armed one is 17.5 days.
- **Magnitude is provisional and severity-insensitive in the money path.** The band has no cited
  calibration, and `advanceIncidentsNight` uses `lossPerDayCents` directly, never
  `eventMagnitude`/severity (`src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`,
  `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`).
- Reachability is probabilistic: with p=0.08 a fixed-seed 365-day run may contain no flood at all,
  so the loop may be unexercised unless the agent arms one (`armCatalogEvent`) or uses the
  `flood-response-year` scenario (shock multiplier 2).

## How to fix

1. Gate the flood trigger on accumulated precipitation/ponded water (for example a multi-day
   rainfall or `pondDepthMmForField` threshold) and derive duration from the rainfall total, or
   mark `major_flood` `aspirational` in the public extreme outlook.
2. Use one duration authority: make the catalog event and `armCatalogEvent` both read
   `majorFloodDurationTicks` (or the declared band) so the same event id cannot mean 3 days or
   17.5 days depending on creation path.
3. Pass the event severity/magnitude into the incident descriptor and scale
   `lossPerDayCents` and the exposure budget by it.
4. Attach a calibration source or band test to the flood magnitude and record it in the
   calibration report.
