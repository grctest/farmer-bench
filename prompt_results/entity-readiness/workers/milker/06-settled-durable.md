# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Pay from the hired band | `settleWorkerPay` (`labor.ts:391-433`) on `hourlyWageCents` set at hire | source-verified |
| Penalty/comp | `payrollPenaltyCents`, `workersCompPremiumCents` | source-verified |
| Morale live | `moraleBand`/`resignationRisk` (`src/farmbench/engine/crew-morale.ts`) | source-verified |

## Trace

- Tool: `pay_payroll`
- Ledger: `postLedgerEntry`
- Symbols: `settleWorkerPay`
- Class: source-verified

## Assessment

Pass.
