# Stage 5 - Payroll

Source-only: no probe. Claims **source-verified**.

Tools: `pay_payroll` (`src/farmbench/tools/registry/labor-payroll.ts:19`, labor domain, `M/A/E`); Night `settleWorkerPay` (`src/farmbench/engine/labor.ts:364`) via `createLaborSystem`, `payrollPenaltyNight`.

| Check | Source-verified behaviour |
| --- | --- |
| Optional amount | `amountCents`/`amount_cents`; defaults to the whole `wagesPayableCents`; must be an integer in `(0, wagesPayable]`. |
| Partial payments | `remaining = wagesPayable - amount`; a partial payment keeps `payrollDueDay`/`payrollDueYearIndex`/`payrollOverdueDays`; a full payment clears them and resets `payrollPenaltyAssessedCents` to 0.
| Accrual draw-down | A same-day payment also reduces each worker's `payAccruedCents` so the Night pass cannot re-accrue the paid wages as a fresh payable. |
| Seven-day deadline | `PAYROLL_DEADLINE_DAYS` 7 (`labour-management.ts`); `payrollPenaltyNight` charges the incremental compounding penalty `(1+rate)^days - 1` on the overdue bill, guarded by a high-water mark and clamped down if the bill shrinks. |
| Workers-comp premium | `workersCompPremiumCents(amount x coveredShare)` posted as a separate `insurance`/`cash` line; covered hands from the worker seam.
| Review withholding | `failedReviewWithholdingCents` escrows wages withheld after a failed critical review (`labor.ts:444`), reported as `reviewWithheldCents` by `pay_payroll`.
| Once-only settlement | Wages payable is decremented; a second call can only pay the remainder. |
| Cash authority | `cashCents: state.finance.cashCents - totalCents` instead of the ledger balance (LC-3). |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass, Settled pass, Repeatable pass.

Stage verdict: **fully functional** with the cash-authority Low (LC-3).
