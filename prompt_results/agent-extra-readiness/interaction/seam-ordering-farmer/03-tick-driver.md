# Stage 3 — Tick driver

**Question:** does `runTick` actually execute systems in the canonical order on
every phase, rather than some other order?

**Verdict: yes for execution and validation of the given list; the driver cannot
detect the semantic producer/consumer inversion because it only enforces
relative index order and set equality.**

## Design intent (lat.md, non-test docs)

- `lat.md/simulation.md#Tick ordering` — `runTick` advances the clock, runs each
  `TickSystem` in order, then checks invariants; the pre-advance clock is passed
  as `completedClock` so systems price the phase that just closed
  (simulation.md:19–23).
- `lat.md/architecture.md#Run lifecycle#Run creation and phase ticking` —
  `endPhase` runs `runTick`, which caches the system set (architecture.md:25–29).
- `lat.md/simulation.md#Farm state and invariants` — invariant gate on night
  close (or `validateAlways`), cheap summary every tick.

## Source-verified trace

1. `src/farmbench/engine/tick.ts#runTick` (83–120):
   - optional `assertSameSystemSet(systems, expected)` (90–92),
   - `validateSystemOrder(systems)` (93),
   - `systemContext = { ...context, completedClock: state.clock }` (94–97),
   - `current = { ...state, clock: advancePhase(state.clock) }` (98–101),
   - `for (const system of systems) current = system.run(current, systemContext)`
     (102–104) — **the caller-supplied array order is the execution order**,
   - `assertSummaryInvariants` (109) and optional full `assertStateInvariants`
     (116–118).
2. There is no phase-specific reordering: the same array is used for morning,
   afternoon, evening and night.
3. Live caller chain (tool path): dispatcher `end_phase` / `end_day` →
   `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` (109–116) →
   `src/farmbench/engine/facade.ts#endPhase` (297–347). `endPhase` supplies
   `resolvedSystems` from the cache / `createStandardSystems` (319) and
   `resolvedExpected` from `standardSystemNames` (326–328); validation defaults
   to night close (`run.validateAlways || phase === 'night'`, 329–331). Other
   live callers: `validity/performance.ts` (171, 458–459),
   `validity/nightly-harness.ts` (191–192).
4. Cache identity: `facade.ts#SYSTEM_SET_CACHE` keyed by
   `farmbench-system-set-v1` + catalog hash + `assemblyOptionsDigest` (315–325),
   so a replay reuses the same ordered set.

## What works

- One choke point; every phase tick goes through it with the same set and order.
- Unknown / duplicate / out-of-order systems throw before any state change
  (`validateSystemOrder`, 144–163); an incomplete set throws via
  `assertSameSystemSet` (127–141).
- The cheap summary tier runs every tick, so cash/ledger/unsafe-counter drift
  introduced by a phase mutation is caught on that tick.

## What is broken / missing for an agent

- **F1 (High):** `runTick` faithfully executes an order that is semantically
  inverted for the named pair. `validateSystemOrder` only compares index
  monotonicity, so scheduler(3)→agronomy(4) passes.
- Validation cadence: full invariant hub is night-only by default (329–331), so
  a cross-system read/write inconsistency on a day phase is only checked by the
  summary tier. This is by design (the docs say so), but means the inverted seam
  is not a validation failure.
- **F6 (Low):** no test asserts that a producer's write is visible to the
  consumer in the same tick, so the driver's behaviour is pinned only by hash
  chains, not by a semantic assertion.

## Fix

See [F1 and F6 in findings-and-fixes.md](findings-and-fixes.md). The driver
itself needs no new runtime path for the reorder fix; the ordering table and its
assembly sites change, and a semantic regression test is added.
