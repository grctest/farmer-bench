# Stage 4 - Canonical order

Is `CANONICAL_SYSTEM_ORDER` the order systems are really invoked each tick?

## What works

- `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:33-50`) fixes sixteen slots: `clock`, `climate`, `events`, `scheduler`, `agronomy`, `livestock`, `apiary`, `aquaculture`, `machinery`, `labor`, `markets`, `supplyShocks`, `competitors`, `finance`, `scoring`, `observation`.
- `runTick` (`src/farmbench/engine/tick.ts:87-120`) advances the clock itself (`advancePhase`, first), then iterates the supplied `systems` array in array order, then checks invariants.
- The array order is enforced against the canonical list, not assumed: `SYSTEM_INDEX` is built from `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:68-70`), and private `validateSystemOrder` rejects unknown, duplicate, out-of-order and `clock` entries (`src/farmbench/engine/tick.ts:144-163`).
- Set completeness is enforced independently: `assertSameSystemSet` compares names against `standardSystemNames` with no subsets or extras (`src/farmbench/engine/tick.ts:127-141`), and the dispatcher's `createSession` passes both `systems` and `expectedSystems` from the same options (`src/farmbench/runner/dispatcher.ts:403-446`), which `advanceSessionPhase` forwards to `endPhase` on every tick (`src/farmbench/runner/phase-advance.ts:116`).
- `createStandardSystems` assembles in canonical order (`src/farmbench/engine/systems.ts:163-231`), and `standardSystemNames` mirrors the conditionals (`src/farmbench/engine/systems.ts:142-160`).
- The three reserved slots are honest: `clock` is advanced by `runTick`; `scoring` and `observation` have no tick factory and are reporting passes performed outside the tick (`scoreFarmRun`, `buildObservation`).

## What is broken or missing

- **`FB-01-04` (Low): the observation's `systems` list is a state-derived guess, not the session set.** `get_observation` calls `buildObservation` without `systemNames` (`src/farmbench/tools/registry/observe.ts:315-360`), so `buildObservation` falls back to `observedSystemNames(state)` (`src/farmbench/engine/observe.ts:3120-3128,3670`). That helper always includes `events`, includes `livestock`/`apiary` only when herds/colonies exist, and never includes `competitors`. But `createStandardSystems` always registers `livestock` and `apiary` when the catalog has them, and `events` only when `options.events` is present (`src/farmbench/engine/systems.ts:145-159,163-231`). The agent can therefore be told a different system set than the one actually ticking - an orientation lie in a lens about canonical order.
- By design, the array is *validated against* the canonical order rather than *iterated from* it. That satisfies the contract, but it means a new system added only to `CANONICAL_SYSTEM_ORDER` (without a factory) would pass validation silently as a reserved slot unless `assertSameSystemSet` is also fed an expected list. The tick path does pass it; direct `runTick` callers without `expected` do not.

## How to fix

- `FB-01-04`: pass the live set into the observation. In `get_observation`, add `systemNames: session.expectedSystems` through the tool context (the dispatcher already has `session.expectedSystems`), or compute `observedSystemNames` from the session rather than from state presence. Add `competitors` when the arena state exists.
- Optional hardening: assert at assembly that every non-reserved `CANONICAL_SYSTEM_ORDER` name has a factory in the standard set, so a reserved slot cannot be silently repurposed.

## Evidence

- `src/farmbench/engine/tick.ts:33-70,87-163`; `src/farmbench/engine/systems.ts:142-231`.
- Live-caller chain: `dispatcher.ts#createSession` -> `advanceSessionPhase` -> `facade.ts#endPhase` -> `tick.ts#runTick` -> `assertSameSystemSet` + `validateSystemOrder`.
- `src/farmbench/engine/observe.ts:3120-3128,3670`; `src/farmbench/tools/registry/observe.ts:315-360`.
- `lat.md/simulation.md#Tick ordering`; `lat.md/architecture.md#Rulesets and comparability`.
- Runtime: not re-probed.
