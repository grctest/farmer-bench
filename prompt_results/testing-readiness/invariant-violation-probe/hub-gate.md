# Hub gate

The hub rejects many malformed shapes with a single-subsystem message, but work-order coverage and operation vocabulary are outside its remit.

- **S** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (`:88–146`) calls the foundation/extra/livestock/community/sensing/waste/manure validators plus `#assertWorkOrders` (`:151`, `:690`); it does **not** call `assertCoverageInvariants` and `WORK_ORDER_OPERATIONS` is not imported (grep over the file).
- **R** a cloned seed-1 state with one injected work order (`operation:'teleport_crop'`, `effectData.kind:'unknown_effect'`, `coverage.doneRuns:[[0,0],[0,0]]` or `[[0,0],[1,0]]`) produced `NO GUARD` from `assertStateInvariants`; the same order fed directly to `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` threw `RangeError: coverage runs must be valid non-empty rectangles`. Finding IP-1 (High).
- **S** positive hub checks (source): schema version, duplicate ids, negative/fractional quantities, cash/ledger mismatch, loan mismatch, invalid contract status, water dates, storage unit — each throws a `TypeError`/`RangeError` naming the subsystem.
- **R** a malformed probe with an undefined `createdTick` was rejected by the generic quantity guard before reaching the work-order check, confirming the hub's shape gate is live.

Verdict: the hub is a genuine single choke point for shape invariants, but two documented work-order invariants are not in it.
