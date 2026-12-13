# Stage 1 - Orientation

Does the agent see that the current phase is Night before choosing an action?

## What works

- The clock phase is part of every observation: `Observation.phase` and `date.phase` come straight from `state.clock` (`src/farmbench/engine/observe.ts:2256-2261,3634-3639`; `src/farmbench/engine/observe-alerts.ts:250-269`).
- The provider prompt header names the phase every round: ``FarmBench day ${clock.day} (${clock.yearIndex}), phase ${clock.phase}, round ${round}/${maxRounds}`` (`src/farmbench/providers/prompt.ts:622`).
- Tool envelopes carry `roundsUsed`/`roundsLeft` for the current phase (`src/farmbench/runner/dispatcher.ts:692-740`), and `availableTools` is recomputed for the session phase (`src/farmbench/runner/dispatcher.ts:1632-1656`).
- The Night phase is a first-class clock phase with a published window (`src/farmbench/engine/clock.ts:20-49`) and a non-interactive flag (`:138-141`).

## What is broken or missing

- **`FB-02-03` (Low): the Night guidance is only rendered in the Evening prompt.** The "Night is passive (no tool calls)..." advisory is guarded by `clock.phase === 'evening'` (`src/farmbench/providers/prompt.ts:632-637`). In a forced or resumed Night session - the only time the agent is actually prompted at Night - the header says `phase night` but the advisory is absent, so the agent gets no explanation of what Night resolves or why mutations will be refused. It also never sees the names of the Night-resolving seams (`manage_water_ops` frost arms, `set_automation` irrigation timers, standing drying/manure rules).
- The tool list at Night advertises tools that will be rejected (`FB-02-02`, see stage 5), which is an orientation problem as much as a gate problem: the agent is told a tool is available and then refused.

## How to fix

- Render the Night advisory for `clock.phase === 'night'` as well as `'evening'` (or move it into the phase window metadata and render it whenever the phase is non-interactive).
- Filter `availableTools` at Night with the same predicate the gate uses (see `FB-02-02`).

## Evidence

- `src/farmbench/engine/observe.ts:2256-2261,3634-3639`; `src/farmbench/engine/observe-alerts.ts:250-269`.
- `src/farmbench/providers/prompt.ts:622,632-637`.
- `src/farmbench/runner/dispatcher.ts:692-740,1632-1656`.
- `lat.md/simulation.md#Phase clock`.
- Runtime: not re-probed.
