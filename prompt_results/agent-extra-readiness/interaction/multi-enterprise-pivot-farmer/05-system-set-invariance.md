# Stage 5 — System-set invariance

**Question:** is `assertSameSystemSet` actually invoked so the pivot cannot
silently change the tick-system set, as `lat.md/simulation.md#Tick ordering`
(`simulation.md:17-23`) and `lat.md/design-decisions.md#Comparability contracts`
(`design-decisions.md:25-27`) require?

## Source trace (file#symbol + live caller chain)

- **Authority.** `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`
  (`tick.ts:26-43`) fixes the sixteen named slots;
  `src/farmbench/engine/tick.ts#assertSameSystemSet` (`tick.ts:127-141`) compares
  the assembled systems' names against an expected set and throws `TypeError` on
  any missing or extra name. It is called from within
  `src/farmbench/engine/tick.ts#runTick` only when `expected` is supplied
  (`tick.ts:90-92`); `validateSystemOrder` (`tick.ts:144-163`) additionally
  enforces order and uniqueness.
- **Live caller chain proving the assertion runs on the season path:**
  - `src/farmbench/runner/phase-advance.ts:116` →
    `src/farmbench/engine/facade.ts#endPhase` (`facade.ts:297-347`). `endPhase`
    resolves `resolvedExpected = expected ?? (systems === undefined ?
    standardSystemNames(defaultOptions) : undefined)` (`facade.ts:326-328`) and
    calls `runTick(run.state, resolvedSystems, { seed }, resolvedExpected,
    { validate })` (`facade.ts:339-344`).
  - `src/farmbench/runner/dispatcher.ts#createSession` builds
    `systems: createStandardSystems(systemOptions)` and
    `expectedSystems: standardSystemNames(systemOptions)`
    (`dispatcher.ts:466-467`), from the same options shape used by `endPhase`
    (`catalogSystemOptions` + catalog animals/apiary/crops/events/etc.,
    `facade.ts:304-314`, `dispatcher.ts:440-455`). `phase-advance.ts:116` passes
    `session.systems` and `session.expectedSystems` into `endPhase`, so the assert
    fires on every agent phase advance.
  - `src/farmbench/engine/systems.ts#standardSystemNames` (`systems.ts:131-149`)
    and `#createStandardSystems` (`systems.ts:152-220`) are the paired builder and
    name contract; both key optional systems (`events`, `animals`/`livestock`,
    `apiary`, `supplyShocks`, `competitors`) off **catalog options**, not farm
    state.
- **Observation of the set.** `dispatcher.ts#invokeToolCore` passes
  `systemNames: session.expectedSystems` into `buildObservation`
  (`dispatcher.ts:1545`), and `observe.ts#buildObservation` reports
  `systems: options.systemNames ?? observedSystemNames(state)`
  (`observe.ts:4369`).

## What works

- The tick set is fixed at session creation from the catalog. Buying a herd,
  establishing bees, buying a machine or buying land mutates `FarmState` but not
  `standardSystemNames` options, so `assertSameSystemSet` compares identical name
  sets before and after the pivot. A silent divergence would throw
  (`tick.ts:136-140`) rather than produce a comparability break.
- The agent-visible `systems` field on the dispatcher path is the same
  `session.expectedSystems`, so an agent sees an unchanged tick set across the
  pivot — matching the promise in `simulation.md:19-23`.
- Name-only comparison means a custom climate/shock instance still satisfies the
  same slot (`assertSameSystemSet` docs, `tick.ts:122-125`; `design-decisions.md:27`).

## What is broken or missing for an agent

- **F4 (Low): non-dispatcher callers see a state-derived set.**
  `src/farmbench/engine/observe.ts#observedSystemNames` (`observe.ts:3739-3747`)
  derives `systems` from state presence (`state.livestock.length > 0`,
  `state.apiary.length > 0`, `state.supplyShocks`), so `buildObservation(state)`
  without `options.systemNames` reports a set that *grows* across the pivot even
  though real physics does not. Live callers of that form are
  `src/farmbench/runner/play.ts:176` and
  `src/farmbench/runner/delegation.ts:123`. It also under-reports events /
  competitors / supplyShocks relative to the catalog-fixed set. The primary AI
  dispatcher path (`dispatcher.ts:1545`) is unaffected, but this is a latent
  observability divergence for any other consumer of `buildObservation`.

**Fix:** F4 in [findings-and-fixes.md](findings-and-fixes.md).

**Evidence:** source-verified. Runtime not re-probed (no fixed-seed system-set
probe was run).
