# Tick order

Checks canonical system order and the invariant gate on every tick.

## Documented intent
- `lat.md/simulation.md#Tick ordering`, `lat.md/invariants.md`: every tick runs canonical systems in order; invariants pass on every tick.

## Current source
- `CANONICAL_SYSTEM_ORDER` and `runTick` validate system order and (when `expected` is supplied) exact set equality. `[source-verified]` (`engine/tick.ts:80–95`).
- `endPhase` derives `validate = options.validate ?? (run.validateAlways === true || phase === 'night')`, so only the 365 Night closes invoke `assertStateInvariants` by default. `[source-verified]` (`engine/facade.ts:303–307`).

## Finding
- **NP-1 (still open, High):** "invariants on every tick" is not the default — 365 of 1,460 ticks run the hub. `[source-verified]`.

## Verdict
System order: **pass**. Invariant cadence: **gap vs docs**.
