# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Posts once | settlement is once-keyed or single-debit | source-verified |
| Durable | state persists in `FarmState` and the invariant hub validates it | source-verified |

## Trace

- Ledger: `postLedgerEntry`
- Class: source-verified

## Assessment

Pass.
