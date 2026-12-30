# Orientation

## Scope

Does observation expose the current tick, phase, and crop-year progress before the agent advances time?

## Contract

- `lat.md/simulation.md#Phase clock` and `lat.md/core-primitives.md#Calendar` describe a 365-day, four-phase clock whose tick is the phase-end unit.
- `buildObservation` returns `{ yearIndex, day, phase, tick, date, ... }` from the clock: `src/farmbench/engine/observe.ts:5509`, return block at `src/farmbench/engine/observe.ts:5993-5996`.
- `get_observation` is wired to that builder at `src/farmbench/tools/registry/observe.ts:350`.
- Observation also publishes `systems` (the session's expected tick systems) and the dispatcher adds round-budget metadata to the envelope (`src/farmbench/runner/dispatcher.ts:179-202`).

## Runtime evidence (seed 1)

Probe: `probes/probe-clock-core.seed1.ts` (output `probes/probe-clock-core.seed1.out`).

- First `get_observation` returned `code: "OK"`, `tick: 0`, `yearIndex: 0`, `day: 1`, `phase: "morning"`, `date.iso: "2026-03-01"`, `date.season: "spring"`.
- The same observation listed the 13 live systems in canonical order.
- After one `end_phase`, the state clock was `{ ticks: 1, day: 1, phase: "afternoon" }`.

What works:

- Tick, day, year index, phase and calendar date are visible before time advances.
- Round budget is visible through the dispatcher envelope (`roundsUsed`, `roundsLeft`, `phaseClosing`).
- A rejected `end_day` response names `enablingTool: "advance_one_day"`.

What is missing:

- The observation has no `ticksRemaining`, `horizonEndAbsoluteDay`, `ticksPerCropYear`, or crop-year progress field (probe booleans all `false`). The agent can see `tick`, so progress is derivable only if it already knows `TICKS_PER_CROP_YEAR = 1460` and the attempt horizon.
- The `end_day` tool description says "Advance the simulation until the next morning.", but the dispatcher rejects it outside reflection with `NOT_IN_REFLECTION` (probe: `endDayCode: "NOT_IN_REFLECTION"`). The correct non-reflection tool is `advance_one_day` (`src/farmbench/tools/registry/labor.ts:867-879`), or `end_phase` with `wake_in_days`.

## Verdict

**Works with an observability gap.** The clock state itself is fully exposed before action; crop-year progress and the attempt horizon are not explicitly published. The `end_day` description mismatch is an agent-facing contract defect (see [findings-and-fixes.md](findings-and-fixes.md#F1)).

