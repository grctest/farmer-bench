# Stage 4 - Spell sequencing

Coherent wet and dry runs without day-to-day whiplash; does the Markov
structure hold in play?

## What works

- The wet/dry chain is a two-state Markov process keyed by meteorological
  season, with seeded uniforms from an isolated `weather` stream and a bounded
  cache (`src/farmbench/engine/weather.ts:242-322`). `source-verified`.
- Streak lengths and tomorrow's wet probability are tracked per day and
  published in `DailyWeather` (`weather.ts:287-299`, `453-459`). The
  observation's `forecastBand` labels today `wet`, `dry` (three or more dry
  days) or `transition` (`observe-views.ts:1890-1900`). `source-verified`.
- The climate regime multiplies the wet transition probability through
  `WET_REGIME_PROBABILITY_MULTIPLIER` (dry 0.65, normal 1, wet 1.35)
  (`calibrated-weather.ts:151-174`) and the regime sequence is whiplash
  suppressed by `coherentRegimeSequence` (`calibrated-weather.ts:111-128`,
  consumed at `weather.ts:1051-1074`). `source-verified`.

## Gaps

- **The Markov chain implies far more wet days than the anchor.** Stationary
  wet fraction is `wetAfterDry / (wetAfterDry + 1 - wetAfterWet)`
  (`calibrated-weather.ts:181-190`): MAM 0.393, JJA 0.532, SON 0.322, DJF 0.292,
  a day-weighted mean of about 0.386, i.e. roughly 141 wet days per year
  against `AMES_ANCHOR.wetDaysPerYear` = 101.8
  (`calibrated-weather.ts:18-31`, `139-149`). The Gamma amount scale hides the
  mismatch by making each wet day lighter, so annual total is preserved while
  spell structure is not. `source-verified` arithmetic; runtime not re-probed.
- The code itself flags that the wet/dry transition convention is
  unconfirmed: the pairs may be `P(wet|wet) / P(wet|dry)` or inverted
  (`calibrated-weather.ts:132-137`). If inverted, the stationary fraction
  changes again (for MAM, 0.26/(0.26+0.52) = 0.333), so the wet-day count is
  unresolved under either reading.
- **Each year repeats the same chain for a seed.** `dailyWeather` keys the
  draws by `(seed, day)` with no year index (`weather.ts:251-264`,
  `388-390`), and `weatherYearFor` only uses the year index to resolve the
  regime (`weather.ts:1680-1699`). Years in the same regime therefore have
  identical wet/dry sequences and identical Gamma draws; a regime change only
  moves the threshold and the amount multiplier. `source-verified`.

## Agent consequence

Spells exist and are coherent, but their frequency is not the calibrated
Ames frequency, and a multi-year run repeats the same spell pattern. An agent
that learns "this seed's dry spell" in year one gets exactly the same pattern
in year two.
