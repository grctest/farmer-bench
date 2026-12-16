# Stage 4 - Spell sequencing

## What works (source-verified)

- Wet/dry persistence is the Markov chain in
  `src/farmbench/engine/calibrated-weather.ts#WET_DRY_MARKOV` (MAM 0.26/0.48,
  JJA 0.21/0.42, SON 0.18/0.39, DJF 0.15/0.35 for P(wet|wet)/P(wet|dry)),
  applied per season through `wetProbability(season, previousDayWet, regime)`.
- Streaks are materialised: `dailyWetStatesForSeed` carries
  `wetStreakDays`/`dryStreakDays` per day, and `dailyWeather` republishes them
  on `DailyWeather` (lines 498-504), so downstream systems can see spell length.
- Multi-year whiplash is suppressed deterministically:
  `coherentRegimeSequence` replaces a dry-wet-dry or wet-dry-wet triple with
  `normal`, and `isWhiplashSequence` is the predicate. Climate regime selection
  (`climateRegimeSequence`, `weatherYearFor`) feeds it.

## Caveats

- The Markov pairs are *provisional*: the table's own comment says the
  P(wet|wet)/P(wet|dry) reading is flagged for source confirmation and would
  invert under the dry-transition convention (source-verified comment,
  lines 133-139). The stationary fraction helper
  (`wetDayStationaryProbability`) inherits that ambiguity.
- The regime multiplier is a flat wet-day probability scale, so a "wet" year is
  more wet days rather than more intense storms; intensity stays Gamma-scaled to
  the monthly normal. That is a modelling choice, not a bug, but it means
  `get_climate`'s regime label over-promises "wet" intensity.
- Spell fields are not exposed in the forecast rows (stage 2), so in play the
  agent cannot see the sequence ahead, only the realized past.

## Verdict

**Functional and coherent** across years; the Markov interpretation is an open
provisional question rather than a wiring failure.
