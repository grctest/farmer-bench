# Stage 4 — Canonical order

**Agent question:** is `CANONICAL_SYSTEM_ORDER` the order systems are really invoked each tick?

## Documented contract (committed-artifact)

- `lat.md/simulation.md#Tick ordering`: one choke point runs every phase tick in canonical order and
  rejects divergent sets; `runTick` advances the clock first, passes the pre-advance clock as
  `completedClock`, then runs systems in order; `assertSameSystemSet` demands exact name match when
  `expected` is supplied.
- `lat.md/design-decisions.md#Comparability contracts`: "sixteen slots", clock advanced by `runTick`,
  scoring/observation are reporting passes, physics systems run in that order; `assertSameSystemSet`
  compares names only.
- `lat.md/architecture.md#Rulesets and comparability`: one frozen realism system set;
  `assertSameSystemSet` rejects added or dropped systems.

## Source evidence (source-verified)

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (lines 26–43) lists 16 names:
  `clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor,
  markets, supplyShocks, competitors, finance, scoring, observation`. `TickSystemName` is derived
  from it; `SYSTEM_INDEX` (line 61) is built by mapping it to indices.
- `src/farmbench/engine/tick.ts#validateSystemOrder` (private, lines 144–163) uses `SYSTEM_INDEX` to
  reject any unknown name, the reserved `clock` name, duplicates, and out-of-order entries. This is
  the live consumer of `CANONICAL_SYSTEM_ORDER` (the constant is otherwise only re-exported by
  `public/engine-core.ts:204`, `public/engine.ts:334`, `api-manifest.json:16`).
- `src/farmbench/engine/tick.ts#runTick` (lines 83–120): asserts the expected set if supplied, calls
  `validateSystemOrder(systems)`, sets `systemContext.completedClock = state.clock` (pre-advance),
  advances the clock once, then iterates `for (const system of systems) current = system.run(...)`
  in the validated order. Summary invariants always run; the full hub follows `options.validate`.
- `src/farmbench/engine/facade.ts#endPhase` (lines 297–347) supplies `resolvedExpected =
  expected ?? standardSystemNames(defaultOptions)` on every tick, so the exact-set check is always
  active in the benchmark path.
- `src/farmbench/runner/dispatcher.ts#createSession` (lines 435–467) binds `systems =
  createStandardSystems(systemOptions)` and `expectedSystems = standardSystemNames(systemOptions)`;
  `#invokeToolDispatch` passes `systemNames: session.expectedSystems` into tool context (line 1545),
  and `observe.ts#observedSystemNames` (line 3746) reports the same names from `standardSystemNames`.
- `src/farmbench/engine/systems.ts#standardSystemNames` (lines 131–149) returns the 13 non-reserved
  slots in canonical relative order; `#createStandardSystems` (lines 151–219) pushes them in that
  order. The doc's "clock/scoring/observation are reserved" is accurate.

## What works

- The canonical order is enforced on every tick: `runTick` validates the caller-supplied array
  against indices derived from `CANONICAL_SYSTEM_ORDER` and rejects any divergence, while
  `endPhase`/`createSession` always supply the exact expected set. No-op, provider and shock runs
  therefore share one physics set.
- `completedClock` is the pre-advance clock, so systems price the phase that just closed, as
  documented.

## What is broken or missing for an AI agent

- **F6 (Info):** `lat.md/design-decisions.md` (line 27) says "twelve physics systems", but
  `CANONICAL_SYSTEM_ORDER` minus the three reserved slots yields 13, and `standardSystemNames` can
  return 13. Doc count is off by one; engine is self-consistent. Fix: update the doc to thirteen and
  note which slots are conditional on catalog options.
- No functional defect found. Note for auditors: `runTick` does not iterate the constant directly —
  it validates the supplied array against it. Correctness therefore depends on `endPhase` and
  `createSession` supplying `expectedSystems`; they do, and lines 91/93 of `tick.ts` are the live
  enforcement points.

## Verdict

**WORKING.** No clock-order defect. One Info-level documentation drift (F6). No runtime probe was run.
