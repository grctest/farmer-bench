# 1. Orientation — tick, phase and crop-year progress visible

**Verdict: PASS (source-verified + runtime-probed).**

## Contract / docs

`lat.md/core-primitives.md#Calendar` — a crop year is 365 days of four phases; `lat.md/tools.md#Observations` — the observation projects clock state to the agent.

## Evidence

- **source-verified** — `src/farmbench/engine/observe.ts#buildObservation` projects `tick`, `day`, `phase`, `yearIndex` into the `Observation`; `src/farmbench/engine/clock.ts#clockAtTick` reconstructs a clock from any tick.
- **runtime-probed** — `seed=1` baseline `get_observation` exposed `tick`, `day`, `phase`, `yearIndex`; `end_phase` traces read `day/phase/ticks` directly from `session.run.state.clock`.

## What works

The agent can observe the current tick, phase and year before and after advancing time; all four phase boundaries are visible.

## What is broken / missing

No orientation defect. The observation does not publish `TICKS_PER_CROP_YEAR` as an explicit progress field, but all inputs to compute it are present.

## Fix

None for this stage.
