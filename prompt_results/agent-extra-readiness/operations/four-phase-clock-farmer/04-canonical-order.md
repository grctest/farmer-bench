# Stage 4 — Canonical order

## Question

Is `CANONICAL_SYSTEM_ORDER` the order systems are really invoked each tick, and does a divergent set fail loudly?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering` says one choke point runs every phase tick in canonical order, lists `clock → climate → … → finance → scoring → observation`, and states that `runTick` throws on a mismatched system set. `lat.md/architecture.md#Rulesets and comparability` says `standard` and `realism_v1` share code but never silently change physics. `lat.md/design-decisions.md#Comparability contracts` says `assertSameSystemSet` rejects missing or extra systems.

## What works

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35` publishes the 16-name tuple. `runTick:72-98` advances the clock first (`advancePhase` at line 89), then iterates the supplied `systems` in array order (`for (const system of systems)` at lines 91–93), then runs `assertStateInvariants` (line 95).
- Order is actually validated, not just documented. `tick.ts#validateSystemOrder:122-141` maps each system name to an index in `CANONICAL_SYSTEM_ORDER` and throws `tick systems must follow canonical order; … is out of order` on inversion, rejects unknown names and duplicates, and explicitly forbids a `clock` entry because `runTick` owns that step.
- Set equality is enforced when the caller supplies `expected`: `tick.ts#assertSameSystemSet:105-119`. Probe `assert_same_system_set_empty` returned `tick systems must match the expected set exactly; missing [climate, events, scheduler, agr…]` — a real rejection, not a no-op.
- The expected set is derived from the same options that build the systems: `src/farmbench/engine/systems.ts#standardSystemNames:124-142` and `#createStandardSystems:145-199` keep the conditionals in sync; `src/farmbench/engine/facade.ts#endPhase:232-289` passes `standardSystemNames(defaultOptions)` as `expected` when the caller uses the default assembly.
- The seed-1 session's expected set (`climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, competitors, finance`) is an exact subsequence of `CANONICAL_SYSTEM_ORDER` after removing the reserved `clock`, `scoring`, `observation` reporting slots and the optional `supplyShocks` hook absent from this catalog. This matches the "scoring/observation are reporting passes, never ticks" note in `systems.ts:122`.

## What is broken or missing for an AI agent

- **The order is not agent-visible.** No tool or observation field reports which systems ran or in what order. An agent that suspects a comparability break cannot verify it through the public surface; only source readers can. This is acceptable for the narrow clock lens but is a discoverability gap relative to `lat.md/architecture.md#Rulesets and comparability`.
- **`CANONICAL_SYSTEM_ORDER` is a superset, not the executed list.** Twelve of sixteen names run in the seed-1 session. A naive agent/docs reader comparing the published 16-name tuple to a 12-system session will conclude the order is violated; the reserved/conditional distinction appears only in code comments (`tick.ts:15-17`, `systems.ts:120-122`). Probe `canonical_order_matches_session: false` is a naive whole-tuple comparison, not a defect.
- **The invariant check is Night-only by default.** `facade.ts#endPhase:266-268` validates only on Night-close ticks unless `validateAlways` is set, so a mid-day physics divergence in a non-night system is not caught until the next Night close. The contract still holds, but the fail-fast window is one day.

## Fix

1. Add a read-only `get_tick_contract` tool (or a `clock.systems` view) that returns `CANONICAL_SYSTEM_ORDER`, the session's `expectedSystems`, and the reserved/conditional names, so an agent can verify comparability without reading source.
2. Clarify `lat.md/simulation.md#Tick ordering` that the published tuple includes reserved reporting slots and conditionally-present systems, and that the *executed* list is `standardSystemNames(options)` in that order.
3. Consider validating invariants on every tick for `--seed 1` determinism probes (`createRun({validateAlways:true})`) when the clock trace is under audit; document that the default is Night-close-only.

## Evidence citations

`--seed 1` probe fields `constants.CANONICAL_SYSTEM_ORDER`, `orientation.expected_systems_from_session`, `orientation.standard_system_names`, `orientation.assert_same_system_set_empty`. Source: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35`, `#runTick:72-98`, `#assertSameSystemSet:105-119`, `#validateSystemOrder:122-141`; `src/farmbench/engine/systems.ts#standardSystemNames:124-142`, `#createStandardSystems:145-199`; `src/farmbench/engine/facade.ts#endPhase:232-289`. Docs: `lat.md/simulation.md#Tick ordering`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/design-decisions.md#Comparability contracts`.
