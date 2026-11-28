# Stage 5 — Night reconciliation

## Contract

Batched finance settlement must close Day with cash equal to the ledger sum.

## Implementation and live-caller chain

`facade.ts#endPhase:303-309` (Night default validate) → `assertStateInvariants:106` → `assertLedger:1001` → `assertLedgerBalanced(state.ledger):1002` + cash equality (`:1003-1005`). `tick.ts:103` validates tick batches.

## Evidence

- **source-verified:** full Night chain.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
