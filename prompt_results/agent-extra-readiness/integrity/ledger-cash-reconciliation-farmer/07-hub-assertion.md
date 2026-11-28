# Stage 7 — Hub assertion

## Contract

`assertStateInvariants` must invoke the ledger balance check on each posting, not just on demand.

## Implementation and live-caller chain

`assertStateInvariants:149 → assertLedger:1001 → assertLedgerBalanced:1002`. `assertLedgerBalanced` is also called from `runner/scripted.ts:1350` and exported publicly; `postLedgerEntry` itself does not call it. Tool commits now go through the hub (`dispatcher.ts:1513`).

## Evidence

- **source-verified:** complete caller inventory of `assertLedgerBalanced`.
- **runtime-probed:** hub caught a 1-cent mismatch at tool commit.

## Verdict

**Partial — [L1, L3](findings-and-fixes.md):** equality is enforced at boundaries, not at the posting primitive.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
