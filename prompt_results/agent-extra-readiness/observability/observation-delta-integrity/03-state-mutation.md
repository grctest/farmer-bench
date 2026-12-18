# Stage 3 - State mutation

**Question:** perform one tool action that produces a notice, a work-order
change and a cash movement.

## Contract (what the docs promise)

- `lat.md/tools.md#Dispatcher sessions`: handlers return a replacement
  `FarmState`; the dispatcher commits it only after validation. `end_phase` is
  owned by the dispatcher, not the handler.
- `lat.md/simulation.md#Phase clock`: four phases per day; Night is
  non-interactive. `lat.md/simulation.md#Tick ordering`: one choke point runs
  every phase tick in `CANONICAL_SYSTEM_ORDER`.
- `lat.md/scheduler.md#Scheduling loop`: the scheduler system posts fuel and
  wear ledger costs, completes work orders, and emits notices.
- `lat.md/finance.md#Night settlement`: Night settles cash, debt and NAV through
  the ordered finance passes.

## Implementation

The cleanest single public action that touches all three surfaces is
`end_phase`:

1. `src/farmbench/tools/registry/clock.ts#clockToolEntries` registers
   `end_phase`; its handler only validates and previews - the dispatcher owns the
   transition (`lat.md/tool-plumbing.md#Time and foundation`).
2. `src/farmbench/runner/dispatcher.ts#invokeToolCore` routes the call; for
   `end_phase` it runs `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase`
   (229) or `#advanceSessionPhase` (109), which call
   `src/farmbench/engine/facade.ts#endPhase` (297).
3. `endPhase` advances the clock and calls `runTick` (facade.ts 340;
   `src/farmbench/engine/tick.ts#runTick`).
4. The scheduler slot runs `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`:
   `runScheduler` progresses orders, `postWorkOrderCosts` (2127-2196) posts a
   balanced fuel/repairs/cash entry, `recordCompletedWorkOrder` (2540) writes the
   operations log for a completed order, and the same pass pushes notices
   (2319-2426, 2361, 2409, 2426).
5. At the Night close, `src/farmbench/engine/finance-system.ts#createFinanceSystem`
   runs the ordered finance passes that move cash/debt and write settlement
   postings (documented in `lat.md/finance-night.md`).

Narrower single-call examples with the same three ingredients:

- `repair_machine`: `src/farmbench/tools/registry/machinery-repair.ts` posts
  `repairs`/`cash` (426, 454), rewrites `repairResumeWorkOrderIds` from
  `src/farmbench/engine/machinery.ts#pausedWorkOrderIdsForMachine` (1178;
  handler 303-306, 386), and the machinery completion pass resumes exactly
  those orders (`machinery-system.ts`, described in `lat.md/machinery-labor.md#Machinery wear`).
- A harvest/till work order completion: `recordCompletedWorkOrder` plus the
  `postWorkOrderCosts` cash entry plus the scheduler notices above.

## What works

- `end_phase` is a real mutation: it advances the clock, runs every system in
  canonical order, posts ledger entries and updates work orders and notices.
- The action is deterministic for a fixed seed: the run seed is published once
  by `src/farmbench/engine/run-config.ts#publishWeatherSeed` in
  `src/farmbench/engine/facade.ts#createRun`, and every stochastic system draws
  from seed-addressed streams (`lat.md/simulation.md#Determinism`).
- The action is atomic per dispatcher call: the dispatcher commits the returned
  state only after invariant and catalog-reference checks
  (`src/farmbench/runner/dispatcher.ts` 1618-1640).
- The before/after observations bracket a real mutation, so the delta is
  exercising real state rather than a synthetic fixture.

## What is broken or missing

1. **The mutation is not observable through delta mode.** The agent can call
   `end_phase` and then `get_observation`, but supplying `mode: 'delta'` is
   rejected (stage 1), so the documented "before and after observations" loop
   cannot be completed through the public tool surface. The only delta that can
   be produced is by calling `observationWithSessionContext` directly in code
   (`tests/unit/engine/p0-observation-pipeline.test.ts` does exactly that).
2. **Even if it were reachable, `end_phase` frequently crosses a day boundary**
   (evening -> night -> morning, or a sleep). `observationDelta` returns the full
   view whenever the day changes (observe.ts 4727-4733), so many of the most
   economically interesting mutations - the Night settlement itself - are not
   delivered as a delta at all. Only within-day phase steps (morning ->
   afternoon -> evening) use the delta path.
3. **The action's cash, notice and work-order effects are spread over several
   observation families.** Cash is in `finance.cashCents`; the notice is in the
   capped notice slice; the work-order change is in the non-terminal list. The
   delta reports them independently with no shared correlation id, so an agent
   cannot tell which notice, order and cash movement belong to the same action.
4. **No mutation is guaranteed to produce all three on every call.** A quiet
   phase may post nothing; the audit's "one action produces a notice, a
   work-order change and a cash movement" claim is only reliably true over a
   season, not per call. That is a property of the simulation, but it means a
   single-call probe is not a stable test without running a season.

## Fixes

- Expose `mode` (stage 1) and add an end-to-end test that calls `end_phase` then
  `get_observation({mode:'delta'})` through `invokeTool`.
- Attach the dispatching call's id (or `fromTick`/`toTick`) to notices and
  postings so a delta can group changes by action; `activity.postings` already
  carries a posting id and tick.
- For the audit harness, use a deterministic scripted sequence of phases rather
  than assuming one call produces all three effects, or assert the union over a
  fixed window.

## Evidence

Source-verified: `src/farmbench/tools/registry/clock.ts`,
`src/farmbench/runner/phase-advance.ts`, `src/farmbench/engine/facade.ts`,
`src/farmbench/engine/tick.ts`, `src/farmbench/engine/scheduler/index.ts`,
`src/farmbench/tools/registry/machinery-repair.ts`,
`src/farmbench/engine/machinery.ts`, `src/farmbench/runner/dispatcher.ts`.
Test-pinned: `tests/unit/engine/p0-observation-pipeline.test.ts` (140-167) uses
direct state replacement and the projection helper, not a dispatcher mutation.
Runtime-probed: none (no test or season simulation was run).
