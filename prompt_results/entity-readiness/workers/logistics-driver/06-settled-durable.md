# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Wages once | `updateWorkerDay` (`src/farmbench/engine/labor.ts:171-191`) + Night two-phase + single `pay_payroll` | source-verified |
| No per-diem line | no per-diem symbol in the labour path was found (`labour-management.ts` payroll helpers) | source-verified (absence) |
| Penalty/comp | `payrollPenaltyCents`, `workersCompPremiumCents` | source-verified |

## Trace

- Tool: `pay_payroll`
- Registry: `laborPayrollToolEntries`
- Ledger: `postLedgerEntry`
- Symbols: `settleWorkerPay`
- Class: source-verified

## Assessment

Pass: per-diem is genuinely absent rather than hidden.
