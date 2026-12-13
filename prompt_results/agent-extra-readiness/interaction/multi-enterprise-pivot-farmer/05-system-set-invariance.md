# Stage 5 - System-set invariance

Prompt stage 5: trace `assertSameSystemSet`; confirm the pivot does not change
the tick-system set.

## What works

- `assertSameSystemSet` (`src/farmbench/engine/tick.ts:127-141`) compares the
  running systems' names with the expected list and throws on any missing or
  extra system. `runTick` calls it whenever `expected` is supplied
  (`tick.ts:94-96`), before `validateSystemOrder` (`97`, `144-163`).
- The live session supplies it: `systems` and `expectedSystems` are built once
  at session creation - `src/farmbench/runner/dispatcher.ts:445-446` - from
  `createStandardSystems(systemOptions)` and
  `standardSystemNames(systemOptions)` (`414-433`), and every phase advance
  passes them into `endPhase` -> `runTick`
  (`src/farmbench/runner/phase-advance.ts:116`,
  `src/farmbench/engine/facade.ts:330-332`, `344`).
- The expected set is a function of **catalog options**, not farm state
  (`src/farmbench/engine/systems.ts:142-160`, `163-231`). A pivot changes state
  only, so it cannot change the set. Livestock and apiary systems are present
  from tick 0 whenever their catalogs are loaded (they always are in the
  dispatcher), even before the farm owns an animal or hive.
- The set and order are pinned by tests:
  `tests/unit/engine/tick.test.ts:73-93`, `94-112`.

So the invariance is structural, not a lucky coincidence: if a future caller
assembled systems from state per phase, `assertSameSystemSet` would throw on
the first mismatch rather than silently diverge.

## What is broken or missing

**MP-02 - the agent-visible system list is state-derived.** `Observation.systems`
comes from `observedSystemNames(state)` (`src/farmbench/engine/observe.ts:3120-3132`,
`3670`), which rebuilds names from state presence - including `animals` only
when `state.livestock.length > 0` and `apiary` only when
`state.apiary.length > 0`. The `get_observation` tool (`tools/registry/observe.ts:315-350`)
and play/delegation views (`runner/play.ts:175`, `runner/delegation.ts:126`)
all call `buildObservation` without the `systemNames` option
(`observe.ts:2901`), so every agent-visible list is the approximation.

Consequence: after the bee pivot the agent sees `apiary` appear in `systems`
even though it ran every tick before, and it never sees `competitors` or
`supplyShocks` when those catalog systems are assembled. The single statement
of "which systems run" that the agent can read contradicts the fixed-set
contract the lens is auditing - the invariance holds in the engine and is
misreported at the interface.

## Fix

- Thread the session's `expectedSystems` into `buildObservation`
  (`systemNames` option already exists at `observe.ts:2901` and is already
  folded into the prompt fingerprint at `724-726`), or make
  `observedSystemNames` derive from the same `StandardSystemOptions` the
  dispatcher uses instead of from state presence.
- Keep `assertSameSystemSet` exactly as it is; it is the right guard.
