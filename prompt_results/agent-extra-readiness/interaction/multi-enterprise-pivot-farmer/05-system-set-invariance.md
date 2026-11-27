# Stage 5 — System-set invariance

## Question

Is `assertSameSystemSet` actually invoked on the live tick path so a pivot cannot silently change the tick-system set?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering` (lines 13–17): one choke point runs every phase tick in canonical order and "rejects divergent system sets"; callers assemble systems via `createStandardSystems` and `standardSystemNames`. `lat.md/design-decisions.md#Comparability contracts` (lines 13–17): `assertSameSystemSet` rejects missing or extra systems so silent physics drift fails loudly. `lat.md/architecture.md#Rulesets and comparability` (lines 21–25) says `runTick` throws on system-set divergence.

## What works

- The assertion is reachable and enforced, not advisory. Live caller chain: `runner/dispatcher.ts#createSession:415` stores `expectedSystems: standardSystemNames(systemOptions)` → `runner/phase-advance.ts:105` calls `endPhase(run, session.systems, session.expectedSystems)` → `engine/facade.ts#endPhase:232,263-287` resolves `expected` and passes it to `runTick(..., resolvedExpected, ...)` → `engine/tick.ts#runTick:79-81` calls `assertSameSystemSet(systems, expected)` → `engine/tick.ts#assertSameSystemSet:105-119` throws on missing/extra names. A direct `runTick(..., [...session.expectedSystems], {validate:true})` call in the probe also completed without throwing.
- `src/farmbench/engine/systems.ts#standardSystemNames:124` derives the expected set from catalog options; with competitors supplied it matched the session set exactly in the probe: `[climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, competitors, finance]`.
- Observed invariance: `systemsAtOpening`, `systemsAfterPivot`, `expectedAfterPivot`, `finalSystems` and `finalExpected` were byte-identical; `systemSetStable: true`, `endPhaseThrew: null`, `assertSameSystemSetThrows: false`, and `assertSameSystemSetAtEnd: "ok"` after 1460 ticks.
- Two identical seed-1 pivot runs produced identical system lists and identical state hashes (`fcb504b8e8e8433…`), confirming the pivot does not perturb determinism.
- `src/farmbench/engine/tick.ts#validateSystemOrder:122-141` additionally rejects unknown, duplicate or out-of-order systems, so canonical order holds alongside set equality.

## What is broken or missing for an AI agent

- No functional defect found on this lens. The guarantee is real and observable through `endPhase`/`advance_one_day` probes.
- One nuance for auditors: `assertSameSystemSet` only runs when `runTick` receives an `expected` argument (`tick.ts:79`). `facade.ts#endPhase` supplies it when `systems === undefined` (line 263–265), and `damage` callers that pass custom `systems` without `expected` skip the check. The two production paths in this audit always supplied it; a custom-system caller could opt out, which is by design for validated Night-close cadences but is not advertised in `lat.md/simulation.md#Tick ordering`.

## Fix

1. No code fix required for the pivot. Optionally document in `lat.md/simulation.md#Tick ordering` that set equality is asserted when `expected` is supplied (which is the default on `facade.endPhase` and dispatcher sessions), so readers do not assume it is unconditional.
2. Keep the existing regression coverage for `runTick` divergence; it is load-bearing for this guarantee.

## Evidence citations

`src/farmbench/engine/tick.ts#runTick:72-98`, `#assertSameSystemSet:105-119`, `#validateSystemOrder:122-141`; `src/farmbench/engine/facade.ts#endPhase:232,263-287`; `src/farmbench/runner/phase-advance.ts:105`; `src/farmbench/runner/dispatcher.ts:415`; `src/farmbench/engine/systems.ts#standardSystemNames:124`; probe fields `systemSet.*`, `year.finalSystems`, `year.assertSameSystemSetAtEnd`, `determinism.hashesEqual`.
