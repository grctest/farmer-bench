# Hub gate

Checks that `assertStateInvariants` runs on every tick/snapshot read and attributes each failure to one subsystem.

## Documented intent
- `lat.md/simulation.md#Farm state and invariants`, `lat.md/invariants.md`: hub gate delegates to one named subsystem validator per failure.

## Current source
- `assertStateInvariants` (`engine/state/invariants.ts:106`) calls the per-domain validators in a fixed sequence and now also loops over work orders calling `assertCoverageInvariants` with an order-id-prefixed error (`:153–163`) and rejects operations outside `WORK_ORDER_OPERATIONS` (`:707`). `[source-verified]`
- Cadence: `endPhase` runs the hub only when `validateAlways` or `phase === 'night'`; `snapshot()` only hashes. `[source-verified]` (`engine/facade.ts:303–307,385–392`).

## Findings
- **IP-1 fixed:** coverage validity and unknown operations are now hub-checked. `[source-verified]`
- **IP-4 still open (Medium):** "every tick / every snapshot read" is not literal. `[source-verified]`

## Verdict
Coverage (IP-1): **pass (now fixed)**. Cadence: **gap**.
