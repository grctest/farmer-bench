# Gate 6 — Settled and durable (refreshed)

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Wages once | `settleWorkerPay` (`labor.ts:399-441`), Night accrual, single `pay_payroll` (`labor-payroll.ts:16-222`) | source-verified |
| No per-diem | zero `perDiem` symbols in `src/` | source-verified (absence) |
| Penalty/comp | `payrollPenaltyCents`, `workersCompPremiumCents` (`labour-management.ts:770-791`) | source-verified |
| Freight/grain once | received-lot id `L-<order.id>-ELEV` idempotency key (`crop-haul.ts:463+`) | source-verified |
| Ledger/NAV invariants | `postLedgerEntry`, `assertStateInvariants`, `scoreFarmRun` | source-verified |
| Wage band bypass | LOG-09 | source-verified |

## Trace

- Tool: `pay_payroll`; Registry: `laborPayrollToolEntries`; Ledger: `postLedgerEntry`; Symbols: `settleWorkerPay`, `postLedgerEntry`, `scoreFarmRun`; Class: source-verified.

## Assessment

**Pass.** Per-diem genuinely absent; wages and freight settle once. See [stage-06](stage-06-payroll-morale-retention.md) and [stage-12](stage-12-economics-invariants-repeatability.md).
