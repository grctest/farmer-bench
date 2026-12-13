# Stage 6 — Unwired helper

Question: find live callers of `cellWeatherInputs`; is it consumed by a tick or tool, or only built in docs/tests?

## Answer: it is consumed by the tick

- Definition: `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` (`weather-field.ts:337`).
- Import: `src/farmbench/engine/spatial/grid-tick.ts:138`.
- Call: `grid-tick.ts:736` inside `updateDirtyChunks`.
- Other references: `tests/unit/microclimate-tails.test.ts:12,310`, `tests/unit/engine/weather.test.ts:7,618`, plus doc mentions in `lat.md/weather.md#Field weather`.

The module header states it is "the live helper used by the realism_v1 grid tick" (`weather-field.ts:11-13`), which matches the call site.

## The actually-unwired helper

`standardCellWeatherFor` (`weather-field.ts`) is recorded in `src/farmbench/validity/authority-map.ts:108-118` as `advisory-no-caller`: "Advisory helper exercised only by tests; live per-cell truth comes from cellWeatherInputs on the settlement path."

## Assessment

The prompt's suspected seam does not exist for `cellWeatherInputs`; it is live. `standardCellWeatherFor` is the dead exported helper and should be removed or documented as legacy. No probe was run.

Runtime behavior: **not re-probed**.
