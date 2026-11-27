# Stage 5 — Night reconciliation

## Question

Does batched finance settlement keep cash equal to the ledger sum at day close?

## Intended contract

`lat.md/finance-night.md`: Night settlement batches finance postings and closes with reconciled cash.

## Evidence

- **Source-verified:** `src/farmbench/engine/tick.ts#runSystems:90-104` runs `CANONICAL_SYSTEM_ORDER` then `assertStateInvariants(current)` at `:103`; the hub calls `assertLedger` (`invariants.ts:147`) which calls `assertLedgerBalanced` and the cash equality check (`:986-990`). `endPhase` validates on night or `validateAlways` (`facade.ts:301-307`).
- **Runtime-probed:** in `probe-hub-committed.ts`, a state with `finance.cashCents` one cent above the ledger survived tool commit but `end_phase` (Night) threw `ledger cash must equal the finance cash balance` — the batched close gate is live.

## Verdict

**Works at Night** (subject to the `endPhase` conditional noted in the fail-fast sibling audit). No separate finding here.
