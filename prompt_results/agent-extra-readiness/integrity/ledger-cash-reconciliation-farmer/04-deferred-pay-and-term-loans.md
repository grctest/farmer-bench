# Stage 4 — Deferred pay and term loans

## Contract

Deferred pay and term loans must post through the ledger and stay reconciled until Night.

## Implementation and live-caller chain

`assertLedger:1006-1009` compares term-loan balances; Night sweeps in `engine/finance/*-night.ts` post and reconcile. Deferred-pay contract fields are validated separately (`invariants.ts:1444-1522`).

## Evidence

- **source-verified:** hub check and Night modules.

## Verdict

**Partial.** Term loans are covered; receivables are not ([L2](findings-and-fixes.md)).

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
