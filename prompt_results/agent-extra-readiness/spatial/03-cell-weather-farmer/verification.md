# Verification

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**: read/grep/glob/write only; no test runner, dispatcher probe, model provider or lat CLI.

## What was verified (source-verified)

- `cellDelta` is called inline by `updateDirtyChunks` (`grid-tick.ts:686`).
- `cellWeatherInputs` is called at `grid-tick.ts:701` — it is **live**, contrary to the prompt's premise.
- `driftExposure01` is consumed at `grid-tick.ts:788` and `:826` — it **has** a consumer, contrary to the prompt.
- Moisture is written back (`:718`); running-day channels are written (`:839-851`).
- Hail swath debits physical quality (`:795-797`).
- `standardCellWeatherFor` has no engine caller (`authority-map.ts:111-116`).
- All draws use the stateless `uniform(seed, 'weather', day, phase, index)` addressing (`weather-field.ts:226-286`, `grid.ts:146-167`).

## What was not verified

- Actual determinism across two calls at runtime (proven from source, not executed).
- Whether any agent-facing briefing renders the LOD notice (the notice is written to `state.notices`; `get_notices` exists).
- Runtime values of `qDayByZone` after a hail day.

## Queries used

- `grep "standardCellWeatherFor|cellWeatherInputs|cellDelta\\(|hailSwathForDay|driftExposure01"` over `src/farmbench`
- `grep "gridQuality|qDayByZone|nutrientQByZone|GRID_LOD"` over `src/farmbench`
- `grep "notices|briefing"` over `src/farmbench/engine/observe.ts`

## Evidence summary

| Claim | Class |
| --- | --- |
| cellDelta inline in tick | source-verified |
| cellWeatherInputs live | source-verified |
| drift consumer exists but inert | source-verified |
| hail reaches physical quality | source-verified |
| per-cell GDD not in crop development | source-verified |
| deltas not exposed | source-verified |

## Verdict

Partially functional. The live per-cell weather path is real and deterministic. The drift/spray branch cannot change a decision, per-cell temperature does not affect crop development, and observability is limited to a post-Night zone mean.
