# Stage 7 — Hub assertion

## Question

Does `assertStateInvariants` actually invoke the ledger balance check on each posting path?

## Intended contract

`lat.md/invariants.md#Invariant hub:9-16`: fail-fast assertion on every mutation boundary.

## Evidence

- **Source-verified:** `assertStateInvariants:147` calls private `assertLedger:986-1000`, which calls `assertLedgerBalanced(state.ledger)` (`:987`) and the cash equality check (`:988-990`). Hub call sites: `facade.ts:185/245/307`, `tick.ts:103`, `effects.ts:115`, `scheduler/index.ts:1268`, `snapshot-storage.ts:344`, `cli/verify-run.ts:28`.
- **Source-verified gap:** `postLedgerEntry:141-199` does **not** call `assertLedgerBalanced`; its only callers are `state/invariants.ts:987` (hub) and `runner/scripted.ts:1350`. The dispatcher tool commit (`invokeToolCore:1508/1560`) does not call the hub.
- **Runtime-probed:** direct hub call on a cash/ledger-mismatched state threw; `soil_test` committed the same mismatch and returned `OK` until Night.

## Verdict

**Conditional.** Finding F1 and F2 in [findings-and-fixes.md](findings-and-fixes.md).
