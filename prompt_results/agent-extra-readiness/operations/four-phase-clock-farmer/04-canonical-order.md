# Canonical order

## Scope

Is `CANONICAL_SYSTEM_ORDER` the order systems are really invoked each tick?

## Contract

- `src/farmbench/engine/tick.ts:26-41` fixes the 16-slot order: clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation.
- `runTick` (`src/farmbench/engine/tick.ts:83-124`) advances the clock first, calls `validateSystemOrder` on the supplied systems, runs them in supplied order, then checks summary invariants and (when enabled) the full invariant hub.
- `endPhase` (`src/farmbench/engine/facade.ts:300-358`) assembles systems with `createStandardSystems` and asserts the exact name set with `standardSystemNames`.
- `lat.md/simulation.md#Tick ordering` records that `clock`, `scoring`, and `observation` are reserved slots (the clock is advanced by `runTick`; the last two are reporting passes with no tick-system factory).

## Runtime evidence (seed 1)

Probe: `probes/probe-clock-core.seed1.ts`.

- Session `expectedSystems` are exactly the 13 live systems in canonical order:
  `climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance`.
- Probe `ordered: true`, `unknownNames: []`.
- The observation's `systems` field matched that list.
- `reservedNotInExpected` is exactly `["clock", "scoring", "observation"]`.

Test evidence: `bun test tests/unit/engine/tick.test.ts tests/unit/engine/tick-completeness.test.ts` passed (22 tests total with clock/property suites), including `runTick` order rejection, exact-set assertion, and facade assembly.

## Caveat

`runTick` itself does not iterate `CANONICAL_SYSTEM_ORDER`; it validates the caller-supplied order and runs that list. A caller that omits `expected` can run an arbitrary subset (tests do this). The production path (`endPhase` → `endPhase` assembled default) always supplies `standardSystemNames` and thus enforces the full set. The three reserved slots are never invoked by `runTick`.

## Verdict

**Pass.** Every live tick system is invoked in canonical order on the production path; no ordering divergence or missing live system was found.

