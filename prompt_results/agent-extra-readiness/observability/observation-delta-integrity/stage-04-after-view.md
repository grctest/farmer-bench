# Stage 4 - After view

Capture the after observation from the same day so delta mode is selected.

## Contract

`get_observation({mode:'delta'})` should return a delta of the changes since the
previous observation for the same session and day.

## What the source shows (verified)

- `observationModeFromArgs` selects delta only for the literal
  `mode:'delta'` (`src/farmbench/runner/dispatcher-transcript.ts:48-60`).
- `observationDelta(previous, current)` returns the full `current` observation
  when there is no previous or the year/day changed
  (`src/farmbench/engine/observe.ts:4008-4018`), otherwise an
  `ObservationDelta` with `fromTick`/`toTick`, optional count deltas, optional
  `financeDelta`, and optional `changes` (`observe.ts:2912-2944,4064-4090`).
- The baseline is per session (`LAST_PROJECTED_OBSERVATION`, a
  `WeakMap<ToolSession, Observation>`, `dispatcher-transcript.ts:40-41`), so two
  sessions cannot mix views.

## Defect

- **OD-01 (Medium)** - a schema-driven provider cannot send `mode:'delta'`:
  the exported `get_observation` schema declares no properties
  (`src/farmbench/tools/registry.ts:1081-1084`) and the fallback argument table
  omits `mode`. The after view is only reachable through the text protocol or a
  direct dispatcher call.

## Verdict

**Delta selection works when the argument arrives; the argument is not published.**
