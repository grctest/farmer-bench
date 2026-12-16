# Stage 5 — Payroll

**Verdict: partially functional.** Paying, partial payment, premium and penalty settlement are wired; the cash mirror is hand-written and review withholding is a one-way accumulator.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `pay_payroll` (labor, M/A/E) accepts `amountCents`/`amount_cents`; `set_workers_comp` exposes coverage | source-verified |
| Reachable | pass | requires `wagesPayableCents > 0`; `INSUFFICIENT_FUNDS` names `borrow_operating_line` | source-verified |
| Executed | pass | posts wages and premium, clears worker accrual, updates payable/overdue | source-verified |
| Effective | pass | 7-day deadline (`PAYROLL_DEADLINE_DAYS` = 7), overdue days drive `payrollPenaltyCents`, premium via `workersCompPremiumCents` | source-verified |
| Observable | pass | returns paid, premium, remaining, covered hands, pay basis, review-withheld total | source-verified |
| Settled/durable | partial | ledger postings are once-only by construction; `finance.cashCents` is decremented by hand (LC-5) | source-verified |

## Trace

- Tool/action/schema: `pay_payroll` (`labor-payroll.ts:19`).
- Handler: `laborPayrollToolEntries` (pay), `settleWorkerPay` (`labor.ts:391`), `failedReviewWithholdingCents` (`labor.ts:469`).
- Engine mutation: worker `payAccruedCents`, `lastSettledPayCents`, `withheldPayCents`; `wagesPayableCents`; `payrollDueDay`, `payrollOverdueDays`, `payrollPenaltyAssessedCents`.
- Scheduler/Night caller: `settleWorkerPay` in `labor-system.ts:963`; `payrollPenaltyNight` in `finance/payroll-night.ts:19`.
- Persisted state/invariants: high-water mark clamped after payment (`payroll-night.ts:143-176`); `assertWithholdingReconciled` requires an unreviewed failed task behind withheld pay.
- Observation/alert: `PAYROLL_LATE_PENALTY` notice, `CRITICAL_TASK_REVIEW_FAILED` notice with `enablingTool: 'verify_task'`.
- Ledger/NAV: `labor` debit + `insurance` debit, `cash` credit.
- Symbols: `PAYROLL_DEADLINE_DAYS` (572), `payrollPenaltyCents` (770), `workersCompPremiumCents` (786).

## Notes

Partial payments keep the due date and overdue counter; a full payment clears `payrollOverdueDays` and resets the assessed high-water mark (192-200), which prevents a later late bill from being silently exempt.
