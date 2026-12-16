# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| 365-day run | not executed | not verified |
| Second season | equity and membership persist | source-verified |
| Economics | priced terms only | source-verified for prices only |

## Trace

- Ledger: `scoreFarmRun`
- Class: not verified at runtime

## Assessment

Not verifiable source-only. Probe: join, deliver, receive a day-30 capital call, exit.
