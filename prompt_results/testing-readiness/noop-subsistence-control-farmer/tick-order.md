# Tick order

`lat.md/simulation.md#Tick ordering` says one choke point runs every phase tick in canonical order and checks invariants; `lat.md/design-decisions.md#Comparability contracts` and `lat.md/architecture.md#Rulesets and comparability` make that order a comparability contract.

## Intent and traced reality

| Claim | Source |
|---|---|
| Canonical 15-slot order (clock → climate → … → finance → scoring → observation) | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (:18) |
| Clock advanced first, systems in order, invariants after | `src/farmbench/engine/tick.ts#runTick` (:71, :86-96) |
| Exact system-set equality guard | `src/farmbench/engine/tick.ts#assertSameSystemSet` (:104) |
| Duplicate / out-of-order systems throw | `src/farmbench/engine/tick.ts#validateSystemOrder` (:121) |
| Standard assembly and expected-name contract | `src/farmbench/engine/systems.ts#createStandardSystems` (:126), `#standardSystemNames` (:106) |
| Facade wires runTick | `src/farmbench/engine/facade.ts#endPhase` (:229, :275-284) |
| Invariant hub | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (:88) |

**Critical divergence from prompt §3.2:** `lat.md/simulation.md#Tick ordering` says `runTick` checks invariants on every tick, which is true at the `runTick` level (`options.validate ?? true`, `tick.ts:93`). But the production caller `endPhase` overrides it: `validate = options.validate ?? (run.validateAlways === true || run.state.clock.phase === 'night')` (`src/farmbench/engine/facade.ts:263-265`). With default settings, invariants are asserted only on the 365 Night-close ticks (and on the pre-tick state at those ticks, `facade.ts:266-268`), not on all 1460 ticks. `lat.md/invariants.md` is precise about this ("every validated tick"), but `lat.md/simulation.md` is not.

`endPhase` also freezes the clock when bankrupt or after owner death (`facade.ts:269-274`).

## Observed results (seed 1)

- 1460 phase ticks completed with no `assertSameSystemSet`, ordering or invariant exception in either the CLI or manual dispatcher run.
- The no-op run uses the standard system set; the finance pass runs only when `completedClock.phase === 'night'` (`src/farmbench/engine/finance-system.ts:81-84`), i.e. exactly 365 times.
- Invariant validation therefore ran on the 365 night transitions (plus the pre-tick check), not on 1460 ticks. No corruption was observed, but the "every tick" assertion in the prompt is not what the code does.

## Classification: **Partial**

Canonical ordering and set completeness are genuinely guarded and fail loudly. The "invariants pass on every tick" claim is false under default settings: invariant execution is deliberately reduced to Night close for performance (`facade.ts:225-227`). This is a documented-in-code performance choice that the design docs understate; the no-op control does not detect a mid-day invariant regression until that day's Night close.
