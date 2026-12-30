# 01 — Orientation

**Scope.** `get_field_status`, `get_climate`: does the agent see the current
year's regime label and the catalog-backed outlook?

## What works

- `get_climate` is registered in
  `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`
  (`climateTool`, order 114, `phase: '*'`, `readOnly: true`) and is present in
  the day-1 `availableTools` list (runtime-probed, seed 1).
- After the first tick it returns the full persisted regime
  (`regimeId`, `kind`, `severity`, `precipitationMultiplier`,
  `temperatureDeltaC`, `growingSeasonShiftDays`, `endsYearIndex`, `endsDay`),
  the bounded `history`, `lastUpdateYearIndex`/`lastUpdateDay`, and the matching
  catalog `definition` (with `min_years`, `max_years`, `annual_probability`,
  multipliers and provenance). Runtime seed 1 after one `end_phase`:
  `climate-normal`, neutral, severity 0.775, ends year 1, definition present.
- `get_observation` carries a `climate` block
  (`src/farmbench/engine/observe-views.ts#buildObservationContext`, published
  through `src/farmbench/engine/observe.ts#buildObservation`) with
  `regime.regimeId`, `kind`, `severity`, `endsYearIndex`, `endsDay` and
  `enabledExtremePack`. Its `weather.forecastBand` publishes the coarse
  `regime: "normal" | "dry" | "wet"`.
- `get_field_status` exposes `seasonPrecipMm`, `rainMmLast24h/48h`,
  `soilWaterMm`, `gddAccrued` — the soil-side consequences of the regime.

## What is broken or missing

**F-01 (High) — day-1 orientation is regime-blind.** `createRun` /
`buildStartingState` never write `state.climate`; the year-0 regime is only
created by `createClimateSystem` on the first tick
(`src/farmbench/engine/weather.ts#createClimateSystem` →
`advanceClimateState`). Consequences (runtime-probed):

- `get_climate` before the first `end_phase` returns
  `{ regime: null, history: [], definition: null }` on every seed.
- `get_observation.weather.forecastBand.regime` is `normal` before the tick,
  whatever the year-0 draw is.
- Seed 2 draws a `drought` year-0 regime; before the tick the agent sees
  `forecastBand.regime: "normal"` and `pWetTomorrow: 0.26`, after the tick
  `"dry"` and `0.169`. Seed 6 (wet) likewise reads `normal`/0.26 then
  `wet`/0.351. Seed 7 (heat) reads `normal`/0.26 then `dry`/0.169.

The first morning's planning reads therefore disagree with the season the
engine is about to settle.

**F-10 (Low) — the observation climate block is thin and has no enabling
hint.** `climateView` publishes only the identity/ends fields, never the
applied `precipitationMultiplier`, `temperatureDeltaC` or
`growingSeasonShiftDays`; neither `climateView` nor `forecastBand` carries an
`enablingTool` pointing at `get_climate`. The agent must discover the
multipliers by making a second call.

**F-09 (Low) — `get_climate` advertises an empty/irrelevant schema.** It has no
hand-written `inputSchema`, so `exportToolSchemas()` serves the generic read
fallback with `days`, `fromDay`, `limit`, `mode`, `toDay`, `yearIndex`,
`zone_id` — none of which it reads. Its description is also stale: "Returns an
empty regime when the run is still in neutral year zero", while `lat.md` and
`weather.ts#climateRegimeForYear` state year zero draws a real regime.

**Outlook.** There is no forward-looking regime outlook: `get_climate` reports
only the currently active record and its catalog definition. The agent cannot
see the next regime or the remaining duration of the current one beyond
`endsYearIndex`/`endsDay`.

## How to fix

1. Seed the regime in `createRun`
   (`src/farmbench/engine/facade.ts#createRun`, after `buildStartingState` and
   `publishWeatherSeed`) with
   `advanceClimateState(undefined, state.clock, options.seed, catalog.climate)`,
   or in `buildStartingState` when given the seed. Then run the climate system
   as an idempotent rollover (it already returns the active regime unchanged).
2. Add the regime multipliers and an `enablingTool: 'get_climate'` hint to
   `climateView` in `observe-views.ts#buildObservationContext`; add
   `enablingTool: 'get_climate'` to the weather `forecastBand`.
3. Give `get_climate` a hand-written closed `inputSchema` (no arguments) and
   add it to `TOOL_ARG_KEYS_BY_NAME` in `input-schema-fallbacks.ts`; correct
   the description.
4. Optionally publish a bounded `expectedRemainingYears` plus the catalog
   probability table as an `outlook` block so the agent has a regime baseline
   to plan against.

Evidence: `source-verified` + `runtime-probed`
