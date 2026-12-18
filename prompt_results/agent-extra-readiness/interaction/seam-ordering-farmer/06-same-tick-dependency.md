# Stage 6 — Same-tick dependency

**Question:** construct the case where agronomy changes trafficability and check
whether the scheduler sees the new value in that same tick.

**Verdict: it does not. There is no same-tick visibility at all — the dependency
is always one tick behind. Static file/symbol derivation only; no runtime probe
was run (operator instruction).**

## The constructed case (source-derived)

Take one phase tick `N` on a field that has been trafficable all season. Let the
day's seeded weather / a flood event make the ground untrafficable, so agronomy's
`N` pass computes `trafficable = false` and writes it.

Tick `N` executes as follows:

1. `tick.ts#runTick` (83–104) advances the clock and iterates
   `CANONICAL_SYSTEM_ORDER`: `climate`, `events`, **`scheduler` (slot 3)**,
   **`agronomy` (slot 4)**, … .
2. At the scheduler's turn, `state.fields[].trafficable` is still the value
   written by agronomy in tick `N−1` (true). `runScheduler` indexes it at
   `scheduler/index.ts:686–688` and gates on it at 971 / 1249 / 1811 / 1889;
   `workWindowGateForDispatch` (598–610) receives that same flag. The active
   order therefore **progresses / dispatches in tick `N`** on ground that is
   actually wet/flooded this phase.
3. Only after `scheduler.run` returns does `agronomy.run` compute
   `soilTrafficable` / `floodActive` and write `trafficable = false`
   (`agronomy.ts:1457–1472, 1562`), using `context.completedClock` (the phase
   that just closed).
4. At tick `N+1`, the scheduler finally reads `false` and pauses the order with
   `field not trafficable` (`scheduler/index.ts:969–1002`).

The mirror case: a drained field that `tileReopensField` reopens in tick `N`
(agronomy.ts:1460–1467) is held by the scheduler through tick `N` and only
becomes workable in tick `N+1`.

## Evidence chain (all source-verified)

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (26–43) and
  `runTick` (102–104) — execution order.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` (1267–1274 weather,
  1447–1472 derivation, 1562 write) — producer.
- `src/farmbench/engine/scheduler/index.ts#runScheduler` (686–688, 971,
  1249, 1811, 1821–1826, 1889) and `#workWindowGateForDispatch` (598–610) —
  consumer.
- `src/farmbench/engine/work-windows.ts#assessWorkWindow` (189–297) — confirms
  trafficability is exclusively the passed flag; `activeEvents` affects smoke
  only.
- `src/farmbench/engine/systems.ts#createStandardSystems` (160–181),
  `facade.ts#endPhase` (319, 340) — proves this is the live season path.

## What works

- The dependency is deterministic and observable: the stale flag is written to
  state and published in observation, so an agent that subtracts one phase can
  reason about it. The lag is not random or hidden-state.

## What is broken / missing for an agent

- **F1 (High):** the producer-before-consumer guarantee is violated for the
  named pair; a settlement-relevant gate (progress / pause, fuel / wear) acts on
  stale state.
- **F6 (Low):** no test constructs this case, so the inversion is invisible to
  CI.

## Fix

Two options, both specified in [F1](findings-and-fixes.md):
(a) reorder the canonical tuple and both assembly sites so `agronomy` precedes
`scheduler`; or
(b) keep the order and add a read-time `effectiveFieldTrafficable(state, field,
completedClock)` used by every scheduler gate/resume path, removing slot-order
dependence. Add the regression test from F6 either way.
