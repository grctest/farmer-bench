# Tick order

Canonical system order and exact-set assertion are intact, but invariants are not checked on every tick under default settings.

- **S** `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick` (`:71`), `#assertSameSystemSet` (`:113`) and `#validateSystemOrder` reject missing, extra, duplicate and out-of-order systems. `src/farmbench/engine/systems.ts#createStandardSystems` and `#standardSystemNames` supply the expected set; production callers pass it (`facade.ts`, `dispatcher.ts`, `phase-advance.ts`).
- **S** `src/farmbench/engine/facade.ts#endPhase` (`:268`) derives `validate = options.validate ?? (run.validateAlways === true || run.state.clock.phase === 'night')` at `:305`; only Night ticks and `validateAlways` runs call `assertStateInvariants`. `applyEffects` and the scheduler add additional validation, but the documented "every tick" claim is not literal. Finding NP-1 (High).
- **S** `createRun` does call `assertStateInvariants`, `assertNoCatalogReferences` and `assertDomainCapabilities` once at opening (`facade.ts:185–187`) — the earlier "unwired domain guard" claim is **STALE** for run creation.
- **R** the 1,460-tick no-op produced no validation exception and a reproducible final hash; only 365 of the ticks were Night closes.

Verdict: system ordering is a positive control; validation cadence is the residual contract mismatch.
