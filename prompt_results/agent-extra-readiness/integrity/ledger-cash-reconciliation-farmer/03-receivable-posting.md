# Stage 3 — Receivable posting

## Contract

A deferred payment must post a receivable without disturbing cash, then settle at Night.

## Implementation and live-caller chain

`ledger.ts:62` includes `receivables` in `CHART_OF_ACCOUNTS`; deferred-pay contract fields are checked in isolation at `invariants.ts:1444-1522`. `assertLedger` (`:1001-1009`) checks only `cash` and `term_loan`.

## Evidence

- **source-verified:** no delegate compares `accountBalanceCents(ledger,'receivables')` with the deferred-pay contract sum.

## Verdict

**Broken — [L2](findings-and-fixes.md):** receivable inconsistency passes the hub.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
