# Stage 2 — Freezing detection

Question: is the cold season actually detected and signalled in time?

## Design intent

`lat.md/machinery-labor.md#Machinery wear` and `lat.md/weather.md#Daily weather` imply freeze detection from live temperature with a calendar prior for planning.

## What works (source-verified + runtime-probed)

- `src/farmbench/engine/machinery.ts#isFreezingSeason(day, temperatureC)` (`:1248-1253`) uses the temperature when finite (`temperatureC < FROZEN_WORK_TEMPERATURE_C`, constant `2` at `:134`); otherwise it falls back to `day <= 45 || day >= 330`. `daysUntilFreezingSeason` (`:1256-1259`) returns `330 - day` inside the season.
- `createMachinerySystem` resolves the temperature from `workWeatherContext` via seed/day/field (`machinery-system.ts:309-316`) and calls `isFreezingSeason(clock.day, weather.temperatureC)`, so a warm December day is not a freeze.
- A late freeze after a valid order pauses work rather than applying wear: orders on frozen ground are collected in `frozenPaused` (`machinery-system.ts:239-265`) and paused with a `frozen_ground` notice (`:494-498`).
- **Runtime-probed:** `isFreezingSeason(330, 5) === false`, `isFreezingSeason(200, 0) === true`, `isFreezingSeason(330) === true` (calendar fallback).

## What is broken / missing for an AI agent

- The temperature passed to detection is a **work context** derived from the order's field (`machinery-system.ts:309-315`); machines with no active order get no freezing evaluation in that pass, while `applyMachineColdExposure` separately uses farm-wide `weatherForRunDay` (`machinery-system.ts:1655-1665`). Two different temperature sources can disagree for a field with a strong microclimate.
- `daysUntilFreezingSeason` is not surfaced through any tool or observation field, so "in time" planning is left to the agent's own calendar arithmetic.

## How to fix

- Centralize the freeze temperature lookup in one helper used by both wear and exposure passes, and publish the deadline day via `get_machinery_status`.
