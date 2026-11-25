# Stage 4 — Spell sequencing

**Design intent.** `lat.md/weather.md#Daily weather` states wet/dry Markov transitions and whiplash suppression by `coherentRegimeSequence`; the prompt asks whether coherent wet/dry runs hold in play.

**Exposed / reachable / functional**

- `dailyWetStatesForSeed` (`src/farmbench/engine/weather.ts:228-260`) walks a 365-day two-state chain using season-specific `wetProbability` (`calibrated-weather.ts#wetProbability` :151-160, `#WET_DRY_MARKOV` :138-148) and publishes `wetStreakDays`/`dryStreakDays` (`:242-248`).
- `amountScale` normalizes Gamma amounts to the monthly normals using `wetDayStationaryProbability` (`weather.ts:337-347`, `calibrated-weather.ts:167-176`), so wet spells produce correlated daily rain rather than isolated speckle.
- Whiplash suppression is live on the nightly climate tick: `advanceClimateState` rejects a drought→wet→drought style candidate (`weather.ts:890-934`) via `isWhiplashSequence` (`calibrated-weather.ts:94-108`); `coherentRegimeSequence` is used by `climateRegimeSequence` (`weather.ts:759-779`).

**Broken / missing for an AI agent**

- The daily chain's coherence is only observable through `isWetDay` and `pWetTomorrow` (`weather.ts:394-399`, `observe-views.ts:1009-1014`); the streak-length fields and the Markov season probabilities are **not** in `buildObservation` or `get_weather_forecast`, so an agent cannot confirm a "coherent wet run" beyond one day at a time.
- The Markdown/table provenance note (`calibrated-weather.ts:131-137`) leaves the transition direction unconfirmed; a wrong convention would invert persistence while still looking coherent.

**Fix.** Publish `wetStreakDays`, `dryStreakDays` and `pWetTomorrow` in the weather view and `get_weather_forecast`, and add a calibration check that the realized wet-day fraction approximates `wetDayStationaryProbability` per season.
