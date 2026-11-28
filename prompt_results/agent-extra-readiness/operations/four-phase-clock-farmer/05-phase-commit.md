# 5. Phase commit — settle exactly once at each boundary

**Verdict: PASS (source-verified + runtime-probed).**

## Contract / docs

`lat.md/runner-internals.md#Phase advancement module` — `advanceSessionPhase` commits a completed phase; `lat.md/simulation.md#Tick ordering` — `runTick` advances the clock then runs systems then checks invariants.

## Evidence

- **source-verified** — `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` calls `endPhase` then `commitSessionPhase`; `#advanceInteractivePhase` drives the evening→night→morning cascade; `#advanceSleepDays` loops per phase with the `wakeInDays * MAX_END_DAY_TRANSITIONS` guard.
- **runtime-probed** — three seed-1 `end_phase` calls advanced ticks 0→1→2→4 across day 1 into day 2 morning; the tick-3 (night) boundary was crossed inside the cascade, i.e. the night phase committed before morning began — no skipped settlement.

## What works

Every boundary is stepped by `runTick` (which advances the clock once per phase) and committed by the phase-advance module.

## What is broken / missing

No double-commit or skipped commit observed. The transcript records tool-call ticks, not one entry per committed phase, so commit counts are inferred from clock deltas rather than transcript length.

## Fix

None for this stage; optionally record a commit marker per phase for direct auditability.
