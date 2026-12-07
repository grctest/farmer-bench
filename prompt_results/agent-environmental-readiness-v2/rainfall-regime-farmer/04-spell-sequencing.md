# Stage 4 — Spell sequencing

Coherent wet and dry runs without day-to-day whiplash: does the Markov structure hold in play?

## What works

- `dailyWetStatesForSeed` walks the season chaining `wetProbability(season, previousDayWet, regime)` (`src/farmbench/engine/weather.ts:267-303`), tracking `wetStreakDays`, `dryStreakDays` and `pWetTomorrow`. It is memoized per `seed:regime`.
- The transition table is seasonal (`src/farmbench/engine/calibrated-weather.ts:139-149`): MAM 0.26/0.48, JJA 0.21/0.42, SON 0.18/0.39, DJF 0.15/0.35.
- Regime conditioning is multiplicative and clamped to [0,1]: dry ×0.65, normal ×1, wet ×1.35 (`src/farmbench/engine/calibrated-weather.ts:151-174`).
- Whiplash suppression exists: `coherentRegimeSequence` replaces a drought-flood-drought (or reverse) middle with `normal` (`src/farmbench/engine/calibrated-weather.ts:94-128`), consumed in `weather.ts:1049`.

## What is broken or missing for an AI agent

- The Markov pairs are explicitly unconfirmed: the doc comment says the plan's convention may be inverted and is "flagged for source confirmation rather than treated as verified" (`src/farmbench/engine/calibrated-weather.ts:132-138`). If the convention is wrong, persistence is systematically too low or too high, which changes spell lengths the agent plans around. (Low, F-5.)
- `coherentRegimeSequence` operates on *yearly* regime labels, not daily wet/dry draws; it cannot smooth day-to-day whiplash within a season. That is a naming/scope gap rather than a defect, but "whiplash suppression" at the daily scale is not what it does.

## What is live

Spell sequencing is real and deterministic from the seed, with regime multipliers actually conditioning the wet draw (`src/farmbench/engine/calibrated-weather.ts:172`).
