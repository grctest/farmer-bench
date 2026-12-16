# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Fee posts once | consult fee posted to the ledger on acceptance (accountant: `professional_fees`) | source-verified |
| Durable | consult records in `FarmState` and retained within `MAX_CONSULTATIONS` | source-verified |

## Trace

- Ledger: `postLedgerEntry`
- Class: source-verified

## Assessment

Pass.
