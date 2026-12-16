# Stage 7 - Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Technical support and economic viability are reported separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| 365-day run | not executed | not verified |
| Second season | bookings settle and are removed; pool re-seeds by week/year | source-verified |
| Economics | priced curve only | source-verified for prices only |

## Trace

- Tool: full season
- Ledger: `scoreFarmRun`
- Class: not verified at runtime

## Assessment

Not verifiable source-only. Probe: fixed seed, book at peak week and off peak, one cancellation, one full-pool week.
