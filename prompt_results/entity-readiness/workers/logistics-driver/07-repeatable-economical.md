# Stage 7 - Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Technical support and economic viability are reported separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| 365-day run | not executed | not verified |
| Second season | worker state persists in `FarmState` | source-verified |
| Economics | band + freight + fuel are priced; no run | source-verified for prices only |

## Trace

- Tool: full season
- Ledger: `scoreFarmRun`
- Symbols: `runTick`, `scoreFarmRun`
- Class: not verified at runtime

## Assessment

Not verifiable source-only. Probe: fixed seed, one logistics driver, 20 hauls across frost and non-frost months.
