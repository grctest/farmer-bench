# Stage 5 — Payroll

**Verdict: partially functional.** Deadline ageing, incremental penalties, comp premium and partial payments are correct; the cash mirror is hand-written.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `pay_payroll` (labor, M/A/E, `amountCents`/`amount_cents`), `set_workers_comp` | source-verified |
| Reachable | pass | requires a positive payable; `INSUFFICIENT_FUNDS` names the operating line | source-verified |
| Executed | pass | wages and premium posted as distinct lines; worker accrual drawn; payable reduced (`registry/labor-payroll.ts:113-200`) | source-verified |
| Effective | pass | 7-day deadline, `payrollPenaltyCents`, `workersCompPremiumCents`, high-water mark clamped after payment (`payroll-night.ts:143-176`) | source-verified |
| Observable | pass | result returns paid, premium, remaining, covered hands, review withholding; `PAYROLL_LATE_PENALTY` notices | source-verified |
| Settled/durable | partial | one posting per obligation; `finance.cashCents` decremented by hand (SH-6) | source-verified |

## Trace

- Engine: `payrollPenaltyNight` (`finance/payroll-night.ts:19`), `PAYROLL_DEADLINE_DAYS` = 7 (`labour-management.ts:572`), `payrollPenaltyCents` (770), `workersCompPremiumCents` (786), `workersCompClaimCents`, `settleWorkerPay` (`labor.ts:391`).
- Persisted state: `wagesPayableCents`, `payrollDueDay`, `payrollDueYearIndex`, `payrollOverdueDays`, `payrollPenaltyAssessedCents`.
- Observation: notices and upcoming obligations.
- Ledger/NAV: `labor` debit, `insurance` debit, `cash` credit.
- Symbols: `payrollPenaltyNight`, `laborPayrollToolEntries`.

## Notes

The reserve bond is isolated from payroll penalties: `payrollPenaltyNight` posts to fines/cash, never the bond. Retry after insufficient funds is clean because the refusal precedes mutation.
