# Stage 4 — Tick wiring

**Question:** does `runTick` invoke the night runner at the correct phase boundary?

## What works (source-verified)

- `runTick` advances the clock first, then runs systems in `CANONICAL_SYSTEM_ORDER`, passing the
  **pre-advance** clock as `context.completedClock`
  (`src/farmbench/engine/tick.ts#runTick`, lines 83–120; `completedClock` set at line 96). The
  `scheduler` slot is index 3 of the sixteen slots (`tick.ts#CANONICAL_SYSTEM_ORDER`, lines
  26–43).
- `createSchedulerSystem` gates the runner on `completedClock.phase === 'night'`
  (`src/farmbench/engine/scheduler/index.ts`, lines 2307–2314). Because `completedClock` is the
  phase that just closed, this fires on the **Night→Morning** tick, i.e. the Night close, once per
  day — not on the Evening→Night transition.
- The runner is called inside the `scheduler` system, not directly by `runTick`; this is the
  documented single choke point. `endPhase` validates the exact system set and runs the full
  invariant hub at Night close (`src/farmbench/engine/facade.ts#endPhase`, lines 297–347; the
  cadence at lines 329–331 is `run.state.clock.phase === 'night' || validateAlways`).
- The phase controller makes this boundary explicit: after `evening` `end_phase` produces
  `night`, `advanceInteractivePhase` immediately performs a second `end_phase` so the Night close
  commits (`src/farmbench/runner/phase-advance.ts#advanceInteractivePhase`, lines 244–252).
- The finance composer gates on the same `completedClock.phase === 'night'`
  (`src/farmbench/engine/finance-system.ts#createFinanceSystem`, lines 138–142) and runs at slot 13,
  after `scheduler`. `lat.md/finance-night.md` confirms the composer's fixed order is hash order.

## What is broken or missing for an agent

- No functional defect at the boundary. The only documentation issue is the "after the scheduler
  pass" phrasing in `lat.md/scheduler.md#Standing night automations` (finding **F6**): the runner is
  *inside* the scheduler system and runs before that system's dispatch, while other night
  settlement systems run later in canonical order.
- The Night pass order is implemented as a hand-written sequence rather than a named array and a
  pinned assertion. A refactor can reorder preamble passes, carry-over and dispatch without a
  guard; this is the prior report's **F5**, still open. Finding **F5**.

## Fix

Document the precise boundary in `lat.md/scheduler.md`: "the `scheduler` system, on the tick whose
`completedClock.phase === 'night'`, runs standing rules first, then carry-over, then dispatch;
the `finance` system follows at canonical slot 13." Extract the intra-scheduler night sequence
into a named ordered list with a comment asserting hash order.

## Evidence

`lat.md/simulation.md#Tick ordering`; `lat.md/design-decisions#Hash order`;
`lat.md/finance-night.md#Night finance internals`; `src/farmbench/engine/tick.ts#runTick`;
`src/farmbench/engine/facade.ts#endPhase`; `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase`;
`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`.
Runtime was not re-probed (static evidence only).
