# Stage 6 - Greenhouse parallel

## What works (source-verified)

- `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor({humidityPct, beneficialReleases})`
  is 1 at or below `MOLD_HUMIDITY_THRESHOLD = 78` and rises above it, reduced by
  0.15 per active beneficial release (capped at 0.5) (lines 209-221).
- `#greenhouseDiseaseFactorForDay(seed, day, climate)` blends inside-cover
  humidity with the day's outside RH by mode exchange (vent 0.35, else 0.12)
  (lines 228-248), and `#advanceGreenhouseNight` integrates outside weather,
  drifts humidity toward the target, charges mode-scaled energy and rolls a
  seeded controller fault (lines 426-536).
- Settlement-time disease pressure for protected fields carries the nightly
  weather blend and warm degree-hours into crop quality via
  `#greenhouseSettlementDiseaseFactor` (`agronomy.ts`, line 1745;
  `greenhouse-climate.ts`, lines 255-279).
- `manage_greenhouse` exposes enable/disable, mode and setpoint, target
  humidity, sticky-card scouting, beneficial releases, service and status
  (`src/farmbench/tools/registry/greenhouse.ts`, lines 40-285).

## Gaps for an agent

- **Regime blindness.** Every greenhouse weather read uses
  `dailyWeather(seed, day)` without the persisted climate, so a drought or
  heat year's outside RH, temperature and energy demand are read from the
  neutral generator (L4; lines 237, 267, 290, 468).
- **Three different disease factors** for the same house: stored-humidity
  only in the observation, blended in status, blended plus degree-hours in
  settlement (N7).
- **Mode changes silently reset target humidity to 70** when the argument is
  omitted (N10).
- **Sticky-card scouting can succeed unpaid** when cash is short (N11).
- **The mold threshold and effective blended humidity are not published** in
  status; only the resulting `diseaseFactor` is. An agent can see the effect
  but not the trigger.

## Verdict

**Functional**: covered-crop humidity drives a real, priced disease factor,
but the agent cannot reconcile the three published values and the weather
input ignores the active regime.
