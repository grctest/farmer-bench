# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| 365-day run | not executed | not verified |
| Second season | lease and standing persist | source-verified |
| Economics | rent priced; no run | source-verified for prices only |

## Trace

- Ledger: `scoreFarmRun`
- Class: not verified at runtime

## Assessment

Not verifiable source-only. Probe: fixed seed, one renewal and one renegotiation.
