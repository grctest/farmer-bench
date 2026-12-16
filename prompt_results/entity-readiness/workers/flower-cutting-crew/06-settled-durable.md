# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Pay posted once | posting key dedupe + Night payroll | source-verified |
| Durable | postings in `FarmState` | source-verified |

## Trace

- Ledger: `postLedgerEntry` via payroll
- Class: source-verified

## Assessment

Pass.
