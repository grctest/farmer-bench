# Phase commit

## Scope

Does each boundary settle its work exactly once as the clock crosses it?

## Contract

- `endPhase` (`src/farmbench/engine/facade.ts:300-358`) runs one `runTick`, which advances the clock once and passes the pre-advance clock as `completedClock` so systems price the phase that just closed (`src/farmbench/engine/tick.ts:83-124`).
- `advanceSessionPhase` (`src/farmbench/runner/phase-advance.ts:109-176`) commits the completed phase through `commitSessionPhase`, keyed by the completed tick/day/phase.
- Evening `end_phase` calls `advanceInteractivePhase` (`src/farmbench/runner/phase-advance.ts:229-276`), which advances evening → night and then night → morning, committing both ticks.
- `assertStateInvariants` reconstructs the clock from `clock.ticks` and rejects a tick/day/phase mismatch (`src/farmbench/engine/state/invariants.ts:1415-1445`).

## Runtime evidence (seed 1)

Probe: `probes/probe-clock-core.seed1.ts` (`probes/probe-clock-core.seed1.out`).

- A persisted session stepped 8 ticks:
  - calls: morning→afternoon (1 tick), afternoon→evening (1 tick), evening→day-2-morning (2 ticks); then reflection close; then the same pattern to tick 8.
  - day-log phase commits: ticks `0,1,2,3,4,5,6,7` with phases `morning, afternoon, evening, night, morning, afternoon, evening, night` — each of the eight completed phases committed exactly once, no duplicate and no gap.
  - The only extra row was the explicit reflection resolution row (`tick 4, phase "reflection"`) created by `end_day`, not a duplicate phase tick.
- After 8 ticks the final clock was `{ yearIndex: 0, day: 3, phase: "morning", ticks: 8 }`.

The one investigation seam suggested by the prompt (a multi-day advance skipping a commit) is tested separately in [06-multi-day-sleep.md](06-multi-day-sleep.md); no skipped or double-counted phase commit was observed.

## Verdict

**Pass.** Each tick boundary settles exactly once, including the night→morning boundary crossed inside a single evening `end_phase` call.

