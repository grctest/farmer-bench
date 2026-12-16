# Stage 4 - Weather application

## What works (source-verified)

- `applyClimateRegime(weather, regime, seed)` shifts every variable per regime:
  drought +2 C tMax, 0.35x precip, 1.25x et0; wet -1 C tMax, 1.45x precip,
  0.7x solar; heat +4 C tMax, 0.8x precip, 1.3x et0; cool -3 C tMax, 1.1x
  precip; neutral unchanged. It rounds and re-derives humidity from the shifted
  temperatures.
- The regime reaches the daily weather through `weatherForRunDay` /
  `weatherForStateRead` (`applyClimateRegimeState`), which every settlement path
  uses.
- A separate `heatSpikeUpliftC` adds a seeded summer spike on top.
- The regime also scales wet-day probability through
  `WET_REGIME_PROBABILITY_MULTIPLIER` in `dailyWeather`, so both frequency and amounts shift.

## Gaps for an agent

- **`variable` applies no shift.** `applyClimateRegime`'s switch has cases for
  drought/wet/heat/cool/neutral but not `variable`, so an enabled variable year
  gets only the heat-spike term; its catalog multipliers are ignored (Medium).
- The regime is applied as a multiplicative overlay on the already-scaled monthly normal, compounding two calibrations (monthly-normal scaling plus regime multipliers) with no clamp; extreme combos can exceed the published anchor (Low).

## Verdict

**Functional**: regimes really shift the season's weather.
