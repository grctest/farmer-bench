# 04 — Tick wiring

## Question

Does `runTick` invoke the night runner at the correct phase boundary?

## Contract and source trace

`lat.md/simulation.md#Tick ordering` says `runTick` advances the clock first
and then runs systems in canonical order, passing the pre-advance clock as
`completedClock`, so systems price the phase that just closed.
`lat.md/simulation.md#Phase clock` says Night is 21:00–06:00 with zero rounds
and that `advancePhase` rolls day 365 into the next `yearIndex`.
`lat.md/runner-internals.md#Phase advancement module` says
`advanceInteractivePhase` handles the evening→night→morning cascade.

Source path:

- `src/farmbench/engine/tick.ts#runTick` (line 83) advances the clock, builds
  `completedClock: state.clock`, and runs the systems in canonical order
  (`clock`, `climate`, `events`, `scheduler`, …).
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (line 2299)
  runs:
  - if `completedClock.phase === 'night'`, call `runNightAutomations(...)`
    (lines 2324–2332);
  - append `NOTICE-AUTO-*` per execution;
  - carry-over cleanup if `completedClock.phase === 'night'`;
  - `runScheduler` dispatch (line 2545).
- `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase` (line 229)
  calls `advanceSessionPhase` from evening → night and, if the clock is now
  night, calls it again night → morning inside one `end_phase` call.

## Probe evidence

- `probe-night-passes-rules.seed1`: the probe's evening boundary was tick 2
  (day 1 evening); calling `end_phase` produced an execution log stamped
  day 1 and a work order with `createdTick: 3` (the day-1 night tick), and
  the clock landed at `day 2, morning, ticks 4`.
- `probe-night-passes-multiday.seed1`: the runner fired on each of five
  consecutive nights; `lastAutomationNight.day` advanced 1 → 5.
- `probe-night-passes-year-boundary.seed1`: with the clock staged at day 365
  night (tick 1459), `end_phase` ran the runner, produced
  `WO-AUTO-R-year-0-365` at tick 1459, and rolled to
  `yearIndex 1, day 1, morning, ticks 1460`.

## What works

- Wiring is correct. `runTick` delegates the Night call to the scheduler
  system, which triggers on `completedClock.phase === 'night'` — the tick that
  completes Night and produces the next morning. It fires exactly once per
  calendar day, including the day-365 boundary.
- The runner sees the same state the tick commits, so its work orders,
  ledger entries and notices persist into the morning observation.

## What is broken or missing

- `runTick` does not call the runner directly; any reader expecting the call
  in `tick.ts` will not find it. The public contract lives in the scheduler
  system (`lat.md/simulation.md#Tick ordering` says the `scheduler` slot owns
  it). No defect, but worth documenting for source readers.
- The agent never observes a `night` phase in normal play:
  `advanceInteractivePhase` performs both transitions inside `end_phase`, so
  the next prompt is `morning`. This is intentional (Night is passive), but it
  means all Night outcomes are read the next morning and the agent cannot
  inspect or fix a failed rule until then.
- The `completedClock.phase === 'night'` condition is duplicated in two
  places in the same scheduler function (the automation branch and the
  carry-over branch). If a future edit changes one condition, the two night
  paths can diverge; extracting a single `isNight` boolean would prevent that.

## Fixes

- Extract `const isNight = completedClock.phase === 'night'` in
  `createSchedulerSystem` and reuse it for both branches.
- Add a test asserting that a single `end_phase` from evening produces exactly
  one `lastAutomationNight` stamp (the 5-day probe already demonstrates this).

## Status

- Evidence class: `source-verified`, `runtime-probed`
- Outcome: **works** (correct phase boundary).
