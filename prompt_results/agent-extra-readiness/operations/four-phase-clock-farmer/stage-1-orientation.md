# Stage 1 - Orientation

Does the observation expose the current tick, phase and crop-year progress before the agent advances time?

## What works

- `Observation` (`src/farmbench/engine/observe.ts:2256`) carries `yearIndex`, `day`, `phase`, `tick` and a resolved `date: DateObservation`, and `buildObservation` fills them straight from `state.clock` (`src/farmbench/engine/observe.ts:3634-3639`).
- `DateObservation` (`src/farmbench/engine/observe.ts:1746`) adds `runDay`, `month`, `calendarDay`, `iso`, `weekday`, `season`, `phase` and `daylightHours`, resolved by `resolveDate` (`src/farmbench/engine/observe-alerts.ts:250-269`). The agent can therefore see day-of-year, season label and daylight before acting.
- Round budget is visible too: `get_observation` returns `rounds {used, left, max, phase}` via the prompt/session options (`src/farmbench/providers/prompt.ts:516-540`), and every tool envelope echoes `roundsUsed`/`roundsLeft` (`src/farmbench/runner/dispatcher.ts:692-740`).
- The provider prompt repeats the coordinate every round: ``FarmBench day ${clock.day} (${clock.yearIndex}), phase ${clock.phase}, round ${round}/${maxRounds}`` (`src/farmbench/providers/prompt.ts:622`).
- Available tools are listed in the envelope (`availableTools`) and in the prompt, so the agent sees enabling tools in the same window.

## What is broken or missing

- **No explicit crop-year progress** (`FB-01-05`). The observation exposes the raw `tick` and `day`, but not `tick % TICKS_PER_CROP_YEAR`, ticks remaining, or a percent. The agent must know to compute `day`/`yearIndex` itself, and a long season context can drift. `TICKS_PER_CROP_YEAR` is published (`src/farmbench/core/calendar.ts:30`) but not in the observation.
- **`systems` is not the live set** (`FB-01-04`): see stage 4.

## How to fix

Add to `Observation` (and `DateObservation`) a derived progress block, e.g. `cropYearTick: clock.ticks % TICKS_PER_CROP_YEAR`, `ticksRemaining: TICKS_PER_CROP_YEAR - (clock.ticks % TICKS_PER_CROP_YEAR)`, `cropYearProgressPct`, computed in `buildObservation` next to `tick`. It is a pure readout; no state change, no hash impact if added to the observation only (observations are not part of the state hash).

## Evidence

- `src/farmbench/engine/observe.ts:2256-2261` (interface), `:3634-3639` (population), `:1746-1756` (date view).
- `src/farmbench/core/calendar.ts:12-30` (`DAYS_PER_CROP_YEAR`, `PHASES_PER_DAY`, `TICKS_PER_CROP_YEAR`).
- `src/farmbench/providers/prompt.ts:622` (per-round orientation line).
- Runtime: not re-probed.
