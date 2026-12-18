# Stage 2 — Storm signal

Question: does a storm raise real blowout risk?

## What works

- **source-verified** `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability`
  (`518-557`) derives a bounded storm intensity from actual weather:
  `max(min(1, rain/25), min(1, max(0, wind-8)/12))`, multiplies the base failure rate by
  `1 + intensity*1.4`, and clamps the result to 0.95. `#tileBlowoutProbability` (`462-511`)
  is the non-storm base: rain, slope, tile condition, age, blocked outlet and controlled
  retention all raise it, clamped to 0.9.
- **source-verified** `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`
  (`71-99`) is the single field wrapper: it returns 0 without an installed tile, derives slope
  from `slopePctForField`, passes persisted condition/outlet fields, and switches to the storm
  variant when `storm === true` with the field-local wind.
- **source-verified** a blocked outlet and poor condition raise the odds, so management
  changes risk.
- **source-verified** the previous F4 ("storm flag is event-driven") is resolved: the Night
  roll passes `storm: true` and the intensity is computed from rain/wind, not from an event id
  (`agronomy-field-weather.ts:174-187`). `lat.md/weather.md:39` documents the storm-conditioned
  roll.

## Gaps

- **source-verified** the probability is rolled once per field per Night with no storm or
  wet-season gate: at as-new condition and 1% slope the base alone is ≈1.27%/Night, ≈99% over
  a year. The function comment says "per wet season" (N3).
- **source-verified** the three published values disagree: settlement uses the storm formula
  with field-local weather; `get_drainage_status` uses the storm formula with regional
  weather; `get_drainage_risk` uses the non-storm formula with rain only (N4).
- **source-verified** `yearsSinceInstall` is never passed, so the age term is dead on the
  live path (N9).
- **source-verified** no event severity from the named `storm` event reaches the roll; only
  the day's generated rain/wind do.

## Fix

- `agronomy-field-weather.ts#blowoutProbabilityForField`: pass
  `yearsSinceInstall` from a persisted install year (N9).
- Gate or recalibrate the nightly roll and add a cooldown (N3, F3).
- Use one shared probability projection for settlement and both read tools (N4).
