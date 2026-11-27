# Stage 4 — Spell sequencing

**Verdict: FUNCTIONAL for persistence; "whiplash suppression" is annual-regime only, not a daily-rain guarantee.**

- `dailyWetStatesForSeed` (`src/farmbench/engine/weather.ts:228-260`) walks days 1-365 using a dedicated splitmix32 keystream (`wetChainUniforms`, `:207-220`) and `wetProbability(season, previousDayWet)` from `WET_DRY_MARKOV` (`calibrated-weather.ts:139-161`). It records `wetStreakDays`, `dryStreakDays`, `pWetTomorrow` and `meteorologicalSeason` (`:239-251`), which `dailyWeather` publishes (`:394-400`). Wet and dry runs are therefore real, seeded and coherent by construction — a two-state Markov chain cannot produce isolated day-to-day flips without a transition.
- `coherentRegimeSequence` (`calibrated-weather.ts:112-128`) rejects wet→dry→wet / dry→wet→dry **across adjacent years**; it is called by `climateRegimeSequence` (`weather.ts:893`) and, via `isWhiplashSequence`, by `advanceClimateState` (`weather.ts:1033-1045`). It does **not** operate on daily rain.
- **Finding (source-verified):** the Markov convention is explicitly provisional — `WET_DRY_MARKOV`'s comment says the wetAfterWet/wetAfterDry pairs are "flagged for source confirmation" (`calibrated-weather.ts:132-138`). Spell lengths are internally consistent but their calibration provenance is unresolved.
- **Finding:** the chain is seeded only by `(seed, month/season)` (`weather.ts:231-237`); a `wet` regime multiplies precipitation *after* the chain is drawn (`applyClimateRegimeState`, `:1534-1559`, and `applyClimateRegime`, `:1115-1130`). A "wet" year therefore has heavier rain days, not more/longer wet spells.

Design intent: `lat.md/weather.md#Daily weather` and `#Climate regimes`; `lat.md/design-decisions.md#Determinism first`.
