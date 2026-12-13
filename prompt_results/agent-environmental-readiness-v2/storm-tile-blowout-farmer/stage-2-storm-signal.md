# Stage 2 - Storm signal: does a storm raise real blowout risk?

## What works (source-verified)

- `tileBlowoutProbability` composes base 0.01 with rain (`min(1, rainMm/120) * 0.1`), slope
  (`min(1, slopePct/15) * 0.04`), condition penalty (up to 0.2), age penalty (up to 0.35), a
  blocked-outlet term (0.08) and a controlled-outlet term, clamped to 0.9
  (`src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability`).
- `stormTileBlowoutProbability` multiplies the base by `1 + stormIntensity * 1.4`, where
  `stormIntensity = max(min(1, rainMm/25), min(1, max(0, windMs-8)/12))`, clamped to 0.95
  (`#stormTileBlowoutProbability`). Heavy rain or high wind therefore does raise risk.
- The Night roll uses field-local rain/wind from `weatherForField` and the storm formula, and is
  suppressed under drought (`rainMm: drought ? 0 : localWeather.precipMm`)
  (`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`).
- Tile age and condition feed the curve in principle, and condition decays annually via
  `decayTileCondition` in the drainage Night pass
  (`src/farmbench/engine/automation.ts#advanceDrainageNight`).

## What is broken or missing

- **Per-day cadence from a per-season curve.** The function is documented as "probability per wet
  season", but the agronomy system runs `AGRONOMY_TICKS_PER_DAY` (4) times per day and the block is
  not phase-gated. The roll is day-keyed (`year*365+day`), so all four phases compare the same
  draw against four probabilities: the effective daily hazard is the phase maximum, not one
  season-scaled value. With a wet day and a degraded tile that max can approach the 0.95 clamp.
- **Age never contributes.** `yearsSinceInstall` is accepted and priced but no production caller
  supplies it (`blowoutProbabilityForField` omits it; both status tools omit it), so the term is
  always 0 even for an old, decayed system.
- No tie to the `storm` event state: risk comes only from the weather numbers, so a recorded storm
  with modest local rain is not treated as a storm.

## How to fix

1. Make the hazard cadence explicit: gate the roll to Night (once per day) or divide the per-tick
   probability by the tick count, and document the daily hazard.
2. Derive `yearsSinceInstall` from the install or `lastTileInspectionYear` and pass it from every
   caller.
3. Feed active storm events into `stormIntensity` (or into `windMs`) so a recorded storm is a
   storm regardless of the local gauge.
