# Stage 6 — Delegated validators

## Question

Are the domain validators actually invoked on every tick, tool commit, and persisted read, or is the hub advisory on some boundaries?

## Intended contract (docs)

`lat.md/invariants.md#Invariant hub` (lines 9–11): the hub "composes every domain assertion and is the only entry point callers use", running checks in a fixed order so a caller cannot check only part of state. Lines 13–34 list the delegated modules: foundation/extra, livestock/community, sensing-marketing-water/waste/manure, and advanced systems. `lat.md/design-decisions.md#Cycle-free module graph` (lines 55–59) explains that cross-domain rules are supplied through context rather than imports. The audit prompt specifically suspected that delegated validators might not run on every boundary.

## What works

- **Delegation itself is fully wired.** A static enumeration found 42 exported `assert*` validators across `invariants-foundation.ts`, `invariants-extra.ts`, `invariants-livestock.ts`, `invariants-community.ts`, `invariants-sensing-marketing-water.ts`, `invariants-waste.ts`, `invariants-advanced-systems.ts`, and `manure-invariants.ts`; all 42 appear in `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-149`. For example `assertAdvancedSystemsState` is called at line 145.
- The instrumented full-year probe wrapped `assertAdvancedSystemsState` and recorded exactly **2560 delegated calls for 2560 hub calls** (`hubToDelegatedRatio: 1`). When the hub runs, its delegated suite runs — no partial composition was observed.

## What is broken or missing

- **The hub itself is not invoked at every boundary**, so delegation coverage inherits the gaps in stages 2, 3, and 5: no hub at the dispatcher tool seam, no hub on persisted reads, and per-tick hub coverage supplied by one system (the scheduler) rather than the tick gate.
- **`assertDomainCapabilities` is a second, parallel validator outside the hub.** Its only production callers are `src/farmbench/engine/facade.ts:155` (`createRun`), `:211` (`restoreRun`, no production caller), and `:271` (`endPhase`, only when `validate` is true). It is absent from `runTick`, `applyEffects`, `parsePersistedState`, and the scheduler. The seed-1 year recorded `domainCallsTotal: 366` (1 at creation + 365 night pre-checks) against 2560 hub calls — **2194 hub invocations had no capability check**. `lat.md/state-model.md#Active domains` (lines 31–35) presents `assertDomainCapabilities` as a fail condition, but it is not part of the single gate.
- `src/farmbench/engine/effects.ts#applyEffects:113` calls the hub but not the capability validator, so a machinery/work-order mutation through `applyEffects` can revalidate state without checking that dependent domains are present.

## Fix

1. Fold `assertDomainCapabilities(state)` into `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (it is pure over `FarmState`) so every hub invocation checks it, then remove the duplicate calls at `facade.ts:155,211,271`. If a separate capability report is needed, keep the function but call it from the hub only.
2. Once stages 2, 3, and 5 are fixed, re-run the counter probe and assert `delegatedCalls === hubCalls` and `capabilityCalls === hubCalls` for tool commits, all four tick phases, and persisted reads.
3. Update `lat.md/state-model.md#Active domains` to state that capability checks are part of the invariant hub, not a separate caller-side step.

## Evidence citations

`lat.md/invariants.md#Invariant hub:7-34`; `lat.md/design-decisions.md#Cycle-free module graph:55-59`; `lat.md/state-model.md#Active domains:31-35`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-149`; `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState`; `src/farmbench/engine/active-domains.ts#assertDomainCapabilities`; `src/farmbench/engine/facade.ts:155,211,271`; `src/farmbench/engine/effects.ts:113`; seed-1 probe fields `season.delegatedAdvancedCalls: 2560`, `season.hubCallsTotal: 2560`, `season.hubToDelegatedRatio: 1`, `season.domainCallsTotal: 366`.
