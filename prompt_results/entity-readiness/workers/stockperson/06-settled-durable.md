# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Pay once | `settleWorkerPay` (`src/farmbench/engine/labor.ts:391-433`) + `pay_payroll` | source-verified |
| Penalty/comp | `payrollPenaltyCents`, `workersCompPremiumCents` | source-verified |
| Morale/quit | `moraleBand`, `resignationRisk` (`crew-morale.ts`) | source-verified |

## Trace

- Tool: `pay_payroll`
- Ledger: `postLedgerEntry`
- Symbols: `settleWorkerPay`
- Class: source-verified

## Assessment

Pass.
