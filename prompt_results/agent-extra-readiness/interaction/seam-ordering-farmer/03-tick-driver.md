# Stage 3 - Tick driver

Prompt stage 3: trace `runTick`; does it actually execute systems in the
canonical order on every phase?

## What works

`runTick` (`src/farmbench/engine/tick.ts:87-120`) is the single phase choke
point:

1. When the caller supplies `expected`, `assertSameSystemSet` demands an exact
   name match - no subsets, no extras (`tick.ts:94-96`, `127-141`).
2. `validateSystemOrder` rejects unknown, duplicate or out-of-order systems
   before any runs (`tick.ts:97`, `144-163`).
3. It advances the clock first (`advancePhase`, `src/farmbench/engine/clock.ts:100-120`)
   and threads the *pre-advance* clock to systems as `completedClock`
   (`tick.ts:98-105`), so systems price the phase that just closed.
4. It then runs the supplied systems sequentially, threading state through each
   (`tick.ts:106-108`), and checks invariants afterwards
   (`tick.ts:109-118`).

Live caller chain:

- `facade.endPhase` resolves the standard assembly (cached by catalog hash and
  options digest), resolves expected names and calls
  `runTick(run.state, resolvedSystems, { seed: run.seed }, resolvedExpected, { validate })`
  - `src/farmbench/engine/facade.ts:301-351`, call at `344`.
- The dispatcher session builds `systems`/`expectedSystems` once at session
  creation - `src/farmbench/runner/dispatcher.ts:414-447` - and the phase
  advance passes them back into `endPhase` -
  `src/farmbench/runner/phase-advance.ts:116`.
- `runTick` is also exported publicly (`src/farmbench/public/engine-core.ts:205`,
  `src/farmbench/public/engine.ts:781`), so an external driver can call it
  directly.

Every phase goes through the same loop: the driver has no phase-specific
branch that reorders or subsets systems. Validation cadence (night close vs
every tick) changes only the invariant scan, not execution -
`facade.ts:333-339`, `lat.md/simulation.md:23`.

## What is broken or missing

- **The driver iterates the caller's array, not `CANONICAL_SYSTEM_ORDER`.** The
  constant is used only as an index for validation (`tick.ts:68-70`,
  `144-163`). That is by design (the doc comment says "when expected is
  supplied, the exact same set"), but it means the canonical order is a
  constraint on callers, not a property of the driver.
- **`expected` is optional.** `runTick(state, [agronomy])` is legal and used by
  unit tests for isolation (`tests/unit/engine/tick.test.ts:17-55`,
  `96-137`). The comparability guarantee therefore rests on every production
  caller passing `expected`; the facade and dispatcher do, but the public export
  does not require it.
- **The driver cannot check read-after-write dependencies.** It enforces slot
  order only. A consumer that runs before its producer satisfies
  `validateSystemOrder` because the slot numbers are increasing
  (stage 6 shows the scheduler/agronomy case).
- **`completedClock` is context, not state.** Systems receive the advanced
  `state.clock` but the old clock in context. Any helper that reads
  `state.clock` instead of `context.completedClock` sees a different tick than
  its neighbours. The systems traced for this audit use `completedClock`
  (`agronomy.ts:1233-1243`, `scheduler/index.ts:2211-2240`), but the seam is
  untyped enough that a future system could mix them.

## Fix

- Keep the exact-set contract, and consider making `expected` mandatory on the
  public `runTick` (or export a separate `runTickIsolated` for tests).
- Add a dependency-edge validation (stage 2 fix) so the driver can reject an
  order that inverts a declared producer -> consumer edge.
- Consider passing the completed clock through a typed field on `FarmState`
  rather than a context cast, or asserting that systems never read
  `state.clock` for settlement math.
