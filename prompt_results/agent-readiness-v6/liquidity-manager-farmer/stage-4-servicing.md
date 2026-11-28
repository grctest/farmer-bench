# Stage 4 — Servicing (liquidity-manager farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`repay_operating_line`, `refinance_loan`, Night interest accrual, term service, emergency-micro period charges, automatic line draws and overdraft distress reconcile principal/interest/cash/debt once.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `repay_operating_line` / `refinance_loan` (M/A/E) | `finance.ts:341` / `:437` | source-verified |
| Interest accrual / service | `finance.ts#accrueInterest:324/#accrueTermLoanInterest:424/#accrueEmergencyMicroInterest:477/#serviceDueTermLoans:543` | source-verified |
| Night order | `finance/lending-night.ts#interestAccrualNight/#settlementSweepsNight` | source-verified |
| Overdraft distress | `credit.ts#applyOverdraftDistress:529` | source-verified |

## Complete trace

- **Public tool/action & schema:** two M/A/E tools; Night helpers are engine-internal.
- **Registration & availability:** `finance.ts#financeToolEntries`; gated by cash/debt.
- **Handler:** repayment/refinance mutate debt and cash; insufficient cash defers/fails observably.
- **Engine mutation:** `syncDebt` reconciles once; interest posted at Night.
- **Scheduler/Night caller:** `createFinanceSystem` Night order accrues interest then settlement sweeps.
- **Persisted state/invariants:** due dates cross year index; unique scheduled IDs.
- **Observation/alert:** `get_financial_report`/`get_upcoming_obligations` disclose due items.
- **Ledger/NAV settlement:** one posting per charge; liabilities in NAV.
- **Exact source symbols:** `finance.ts#repayOperatingLine/#accrueInterest/#serviceDueTermLoans`, `credit.ts#applyOverdraftDistress`.

**No finding.** Reconciliation and recovery are source-supported.
