# Stage 5 — Payroll

Persona question: does `pay_payroll` (optional amount), Night `settleWorkerPay`, the seven-day deadline, workers-comp premium and `payrollPenaltyNight` settle wages/penalties once, handle partial payment, withholding and due-date clearing?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `pay_payroll` (`labor-payroll.ts:19`) |
| Reachable | Pass | wages payable > 0 |
| Executed | Pass (source-verified) | `settleWorkerPay` (`labor.ts:351`); `payrollPenaltyNight` (`payroll-night.ts:19`) |
| Effective | Pass (source-verified) | withholding from review state; incremental penalty against an assessed high-water mark |
| Observable/recoverable | Pass | `CRITICAL_TASK_REVIEW_FAILED` notice with `verify_task`; `PAYROLL_LATE_PENALTY` |
| Settled/durable | Pass (source-verified) | penalty posted once incrementally; assessed mark clamped when the bill shrinks (`payroll-night.ts:159-177`) |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `pay_payroll` accepts optional `amountCents`/`amount_cents`.
- **Registration/availability:** one entry.
- **Handler/engine:** `settleWorkerPay` (`labor.ts:351`) settles `payAccruedCents`, withholds `failedCriticalPayCents` or the reviewed-bad amount, and emits an escrow notice; `failedReviewWithholdingCents` (`:431`) prices failed critical tasks.
- **Scheduler/Night caller:** `payrollPenaltyNight` (`finance-system.ts:175`).
- **Persisted state/invariants:** `PAYROLL_DEADLINE_DAYS = 7` (`labour-management.ts:578`); `payrollPenaltyAssessedCents` high-water mark; `withheldPayCents` reconciled by `assertWithholdingReconciled` (`labor.ts:403`).
- **Observation/alert:** `PAYROLL_LATE_PENALTY`, `CRITICAL_TASK_REVIEW_FAILED`.
- **Ledger/NAV:** incremental `fines`/`cash` posting; `workersCompPremiumCents` quoted alongside the pay run (`labour-management.ts:792`).
- **Source symbols:** `pay_payroll`, `settleWorkerPay`, `failedReviewWithholdingCents`, `payrollPenaltyCents`, `workersCompPremiumCents`, `payrollPenaltyNight`.
- **Evidence class:** source-verified.

## Notes

The payroll late penalty is incremental (`cumulative - assessed`) and the assessed mark is clamped down when the bill shrinks, so a later overdue increase still posts. No duplicate-posting defect was source-established here.
