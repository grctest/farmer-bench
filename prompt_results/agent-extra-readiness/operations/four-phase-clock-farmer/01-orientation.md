# Stage 1 — Orientation

Question: does the agent see the current tick, phase and crop-year progress before advancing time?

## What works

- **source-verified** `src/farmbench/engine/observe.ts#buildObservation` returns
  `yearIndex`, `day`, `phase`, `tick: clock.ticks` and a resolved `date` (observe.ts:4327-4334),
  so a tool-only agent can locate itself in the 1460-tick year without reading source.
- **source-verified** the same observation carries cash, opportunities and the tool-facing
  slices built from `state.clock`, and `run-manifest.ts:68` stamps a timestamp hour from
  `PHASE_WINDOWS[clock.phase].startHour`.
- **source-verified** `src/farmbench/runner/dispatcher.ts#sessionPhase` reports
  `reflection` or `run.state.clock.phase`, and the round-budget helpers key on
  `${yearIndex}:${day}:${phase}` (`phaseRoundKey`), so orientation survives reflection.

## Gaps

- Crop-year *progress* is exposed as raw day/tick only; there is no percentage or
  remaining-days field, and no per-phase tick window (`startTick`/`endTick`) is published.
  The agent must derive `day*4` arithmetic itself.

## Fix

- In `observe.ts#buildObservation`, add `cropYearProgress: { dayOfYear: day, ticksElapsed: clock.ticks % TICKS_PER_CROP_YEAR, ticksRemaining }`
  next to `tick`, sourced from `core/calendar.ts#TICKS_PER_CROP_YEAR`.
