# Verification log — invariant-violation probe

Seed `1`, provider-free. Runtime probes ran on `/home/opencode/farmprobe` (byte-copy of workspace source/dependencies; live mount EIO). No workspace file was changed.

Runtime-probed (R):
- `createRun({seed:'1'})` → opening state used as injection base.
- Injected work order with `operation:'teleport_crop'`, `effectData.kind:'unknown_effect'`, `status:'queued'`, safe numeric fields, and `coverage.doneRuns = [[0,0],[0,0]]` then `[[0,0],[1,0]]`:
  - `assertStateInvariants(clonedState)` → `NO GUARD` in both variants.
  - `assertCoverageInvariants(order)` → `RangeError: coverage runs must be valid non-empty rectangles` in both variants.
  - `WORK_ORDER_OPERATIONS.includes('teleport_crop')` → `false`.
- A first malformed probe missing `createdTick` was rejected by the generic quantity guard (`workOrders.WO-X.createdTick=undefined`); this confirmed the hub is live but is not used as evidence for IP-1.
- A malformed ledger probe failed in the probe harness itself (`badLedger.ledger.entries` undefined) and is **not** reported as a gate result.

Source-verified (S): `lat.md` invariants/simulation/state-model/state-seams/finance/scheduler/machinery-labor/environmental-systems/compliance-trade/livestock-systems/error-model docs; `engine/state/invariants.ts`, `invariants-*.ts`, `manure-invariants.ts`, `engine/delegation.ts`, `engine/scheduler/work-orders.ts`, `engine/scheduler/index.ts`, `engine/ledger.ts`, `engine/active-domains.ts`, `core/money.ts`, `core/units.ts`, `core/fallback-warnings.ts`, `runner/dispatcher.ts`, `facade.ts`, `tools/tool-codes.ts`.

Not run: targeted livestock/manure/environment injection, a direct org-cycle injection, and `lat check` (CLI unavailable/mount EIO). These are labelled source-only in the area docs.
