# Stage 3 — Persistence

Persistence has two meanings for this persona: (a) a regime should last several years and roll into bounded history, and (b) the sequence should suppress wet→dry→wet whiplash. The first is implemented in persisted state; the second is documented but dead code. In a single scored year neither effect reaches the agent, because the regime never starts.

## What works

- `advanceClimateState` (`src/farmbench/engine/weather.ts#advanceClimateState:554-583`) writes a regime once and keeps it while `active.endsYearIndex`/`endsDay` have not passed (`:560-567`), rolls the expired regime into a bounded `history` slice of 12 (`:570-576`), and stamps `lastUpdateYearIndex`/`lastUpdateDay` (`:577-578`).
- `climateRegimeStateForYear` (`weather.ts:496-547`) derives a duration from `min_years`/`max_years` via the seeded `climate-duration` stream (`:516-527`) and a 0.6–1.0 severity via `climate-severity` (`:529-535`), then persists `startedYearIndex`, `endsYearIndex`, `endsDay: 365`, the multipliers and `regimeId` (`:536-546`).
- The climate tick (`createClimateSystem`, `weather.ts:590-607`) runs every tick before the scheduler (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:19-32`) and writes the new state (`:602-604`).
- State invariants validate the active regime's end date, history uniqueness, and last-update date (`src/farmbench/engine/state/invariants-advanced-systems.ts:706-759`), so a stale regime fails loudly. [[lat.md/invariants#Advanced systems]]
- Multi-year drivers loop whole crop years inside one run session (`src/farmbench/runner/lifecycle-drivers.ts:906-...`), so a 2-year probe would let `clock.yearIndex` reach 1 and create a regime.

## What is broken or missing for an AI agent

- **F-01 — no persistence is observable in a scored year.** With `SEASON_HORIZON_DAYS = 365` (`src/farmbench/season/manager.ts:8`) and the year-0 guard (`weather.ts:568`), `state.climate` is never populated during the 365 days the agent plans for. `history` is always empty in `get_climate`'s result (`advanced-systems.ts:1637`), so an agent cannot learn that a wet regime persisted from a prior year or that a whiplash was suppressed.
- **F-03 — whiplash suppression is dead code.** `isWhiplashSequence` (`src/farmbench/engine/calibrated-weather.ts#isWhiplashSequence:68-82`) and `coherentRegimeSequence` (`:85-95`) implement exactly the dry→wet→dry / wet→dry→wet suppression described in [[lat.md/weather#Daily weather]], and `WET_DRY_MARKOV` (`:112-121`) plus `wetProbability` (`:124-134`) provide seasonal persistence probabilities. Caller traces: the only imports are in `tests/unit/engine/calibrated-weather.test.ts:10,25,61,69,73-75`; `src/farmbench/engine/weather.ts:9-13` merely re-exports `WET_DRY_MARKOV` and `PRECIPITATION_GAMMA`, and no src file consumes them. Neither `advanceClimateState` nor `climateRegimeStateForYear` calls any of them. The successor regime after expiry is a fresh independent draw (`weather.ts:569`), so a wet spell can be immediately followed by drought — the exact whiplash the persona is meant to discount.
- **Duplicate/divergent advance path.** `createAgronomySystem` calls `advanceClimateState(state.climate, context.completedClock, seed)` again (`src/farmbench/engine/agronomy.ts:508-512`) with the **old** clock and **no catalog**, while the climate tick used the **new** `state.clock` and the (in realism_v1) catalog (`weather.ts:596`). At a regime boundary the two can disagree about which regime is active; the agronomy copy is redundant with the canonical tick and reintroduces the exact drift the tick-order comment in `weather.ts:583-589` says it avoids. [[lat.md/simulation#Tick ordering]]
- `gammaPrecipMm` / `PRECIPITATION_GAMMA` (`calibrated-weather.ts:143-172`) are likewise unwired: the live `dailyWeather` still builds precipitation from monthly normals × intensity (`weather.ts:103-148`, `:126`), so there is no wet-day persistence or calibrated amount distribution behind the regime label.

## How to fix

1. Make `advanceClimateState` call `coherentRegimeSequence` when drawing the successor: classify the just-expired regime and the candidate draw into `WeatherRegime` (`wet|normal|dry`), reject a whiplash by substituting the previous label, and persist the same sequence through `climateRegimeSequence` so tools and simulation agree.
2. Use `wetProbability(meteorologicalSeasonForMonth(month), previousDayWet)` and `gammaPrecipMm` inside `dailyWeather`/`weatherForRunDay` so the seeded wet/dry persistence and precipitation bands are real, with RNG stream isolation preserved ([[lat.md/simulation#Determinism]]).
3. Delete the redundant `advanceClimateState` call in `agronomy.ts:508` and have agronomy read the already-settled `state.climate` from the tick; if a local copy is required for clock skew, pass `state.clock` and the catalog and document the choice.
4. Add a seeded 3-year regression asserting no wet→dry→wet transition and a non-empty `get_climate().history` by the start of year 3.

## Evidence

Source-verified: `weather.ts:496-607,9-13,103-148,583-589`; `calibrated-weather.ts:61-172`; `tests/unit/engine/calibrated-weather.test.ts:10,25,61,69,73-75`; `agronomy.ts:504-519`; `tick.ts:19-32`; `facade.ts:240-256`; `season/manager.ts:8`; `state/invariants-advanced-systems.ts:706-759`. Runtime 2-year probe unavailable (environment EIO), see folder README.
