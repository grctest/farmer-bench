# Stage 7 - Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Technical support and economic viability are reported separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| 365-day run | not executed | not verified |
| Second season | machine and worker state persist | source-verified |
| Economics | priced inputs only | source-verified for prices only |

## Trace

- Tool: full season
- Ledger: `scoreFarmRun`
- Symbols: `runTick`, `scoreFarmRun`
- Class: not verified at runtime

## Assessment

Not verifiable source-only. Probe: fixed seed, one combine operator, 365 days with a cold start, an overdue service and a header mismatch.
