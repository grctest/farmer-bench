# Stage 4 — Spell sequencing

The persona expects coherent wet and dry runs with season-specific Markov persistence and whiplash suppression. In play, daily wet/dry comes from a five-day Gaussian smoothing filter applied to an independent normal per day — not a two-state Markov chain — and whiplash suppression operates on *multi-year annual regime labels*, not daily spells, and is itself unwired. The agent therefore gets persistent-looking weather but no measurable, season-calibrated spell structure.

## What works

- A primitive persistence mechanism does exist: `persistentNormal(seed, day, phase)` (`src/farmbench/engine/weather.ts:902-917`) forms a weighted average of up to five daily normals with weights `1, 0.65, 0.65², …` (`TEMPERATURE_PERSISTENCE = 0.65`, `TEMPERATURE_PERSISTENCE_DAYS = 5`, `weather.ts:94-95`). Used for rain occurrence (`weather.ts:121-122`), it produces correlated wet/dry runs rather than day-to-day white noise.
- The calibrated tables are internally coherent and deterministic: `WET_DRY_MARKOV` (`calibrated-weather.ts:112-122`) publishes season-specific `wetAfterWet`/`wetAfterDry`, `wetProbability` (`:125-134`) reads them, `isWhiplashSequence` (`:68-82`) detects dry–wet–dry / wet–dry–wet triple flips, and `coherentRegimeSequence` (`:85-101`) rewrites whiplash mid-values to `'normal'`. All are covered by `tests/unit/engine/calibrated-weather.test.ts:54-77`.
- Determinism is intact: all draws are seed-addressed (`RNG_STREAMS`, [[lat.md/design-decisions#Design decisions#Determinism]]), so spell sequences are replayable even though they are not the calibrated ones.

## What is broken or missing for an AI agent

- **The Markov chain is dead.** `WET_DRY_MARKOV` / `wetProbability` are referenced only by `weather.ts:9-13` re-exports and tests; `dailyWeather` uses `persistentNormal(...) > RAIN_SCORE_THRESHOLD` (`weather.ts:121-122`, threshold `0.253347` at `:93`). Because the filter normalizes by `sqrt(Σw²)`, this is a standard-normal threshold giving roughly 40% "wet" days, versus the anchor's `101.8 / 365 ≈ 27.9%` (`calibrated-weather.ts:26`). The agent is playing a wetter, differently-persistent world than the anchor describes.
- **Whiplash suppression is the wrong abstraction and is unwired.** `WeatherRegime = 'wet' | 'normal' | 'dry'` (`calibrated-weather.ts:65`) labels *annual* regimes; `coherentRegimeSequence` therefore cannot suppress *within-season* daily whiplash. Its only callers are tests. The live multi-year builder `climateRegimeSequence` (`weather.ts:429-443`) never calls it, and a single-year run has only one regime anyway. [[lat.md/weather#Weather and climate#Climate regimes]]
- **No observable spell state.** There is no `previousDayWet`, no `wetStreakDays`, no `dryStreakDays`, no `season` (MAM/JJA/SON/DJF) and no Markov probability in `FieldObservation` (`observe.ts:173-190`) or any tool. `meteorologicalSeasonForMonth` (`calibrated-weather.ts:48-58`) is test-only. An agent cannot "track wet/dry spell sequencing" because the game never publishes spell state.
- **Transition convention is uncalibrated.** The `WET_DRY_MARKOV` comment admits the plan's P(wet|wet)/P(wet|dry) ordering is "provisional ... flagged for source confirmation rather than treated as verified" (`calibrated-weather.ts:105-111`). Even if wired, the direction could be inverted.
- **Spatial coherence targets are tables only.** `convectiveRainCorrelation` and `SPATIAL_WEATHER_CORRELATION` (`calibrated-weather.ts:186-200`) are likewise unreferenced by the live field-weather path `fieldWeather` (`weather.ts:348-394`), which uses an independent per-field `precipFactor` draw (`:366`). Rain bands are not spatially coherent in play.

## How to fix

- Replace the rain-occurrence branch of `dailyWeather` (`weather.ts:121-126`) with a seeded two-state chain driven by `wetProbability(meteorologicalSeasonForMonth(month), previousDayWet)`, using `gammaPrecipMm` for wet-day amounts; persist `previousDayWet` on the weather seam so consecutive days chain deterministically.
- Add a daily whiplash check (reject implausible 1-day wet→dry→wet flips within a season) distinct from the multi-year `coherentRegimeSequence`, and assert a seeded season lands near 101.8 wet days within the 10% tolerance.
- Publish `meteorologicalSeason`, `previousDayWet`, `wetStreakDays`, `dryStreakDays` and `pWetTomorrow` through `get_climate`/`get_weather_forecast` with `enablingTool` for planting/fieldwork decisions.
- Confirm the Markov transition convention against the Plan 29 source before wiring; use `convectiveRainCorrelation` in `fieldWeather` so nearby fields share a rain band.

## Evidence

Source-verified: `calibrated-weather.ts:48-58,65,68-101,105-134,186-200`; `weather.ts:93-95,121-126,348-394,429-443,902-917`; `tests/unit/engine/calibrated-weather.test.ts:54-77`; `observe.ts:173-190`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
