# Stage 4 — Spell sequencing

Wet and dry runs must stay coherent without day-to-day whiplash, and a regime must change the sequencing.

## What works
`WET_DRY_MARKOV` publishes seasonal transition pairs (`src/farmbench/engine/calibrated-weather.ts:139-149`) and `coherentRegimeSequence` rejects drought–flood–drought whiplash (`:112-128`). `dailyWetStatesForSeed` builds a seeded two-state chain with `wetStreakDays`/`dryStreakDays` and caches it (`weather.ts:231-263`), and `dailyWeather` publishes them (`:397-403`).

## What is broken or missing for an agent
The chain is keyed only on `seed`; the regime multiplier is applied afterwards in `applyClimateRegimeState` (`weather.ts:1547-1600`). Wet/dry state, streaks and `pWetTomorrow` are therefore identical in wet and dry regimes — a multi-year regime changes rain amounts but not spell structure. This is the top finding `findings-and-fixes.md#F1`.

## Fix
Pass regime into `wetProbability`, key the cache on `(seed, regime)` and assert a metamorphic relation against `wetDayStationaryProbability` (`calibrated-weather.ts:168`).

## Evidence
[S] source-verified. Design intent: `lat.md/weather.md#Daily weather` and `lat.md/design-decisions#Determinism first`.

## Renewal (current source)

Stage is now fully functional: `wetStateForDay(seed, day, regime)` (`weather.ts:271,352`) takes the climate regime and `WET_REGIME_PROBABILITY_MULTIPLIER` (`calibrated-weather.ts`) conditions the wet draw, so streaks and `pWetTomorrow` differ by regime. The former "broken under regime" verdict is resolved.
