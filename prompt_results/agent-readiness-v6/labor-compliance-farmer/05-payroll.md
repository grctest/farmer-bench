# 83 / Stage 5 — Payroll

Public tool: `pay_payroll` (`tools/registry/labor-payroll.ts:15-185`,
domain `labor`, `M/A/E`). Engine: Night `settleWorkerPay`
(`engine/labor.ts:356-398`) via `createLaborSystem`
(`engine/labor-system.ts:1221-1225`); late leg `payrollPenaltyNight`
(`engine/finance/payroll-night.ts:97-160`); pricing
`PAYROLL_DEADLINE_DAYS=7`, `payrollPenaltyCents` compounding 2%/day,
`workersCompPremiumCents` 6% (`engine/labour-management.ts:578-584,776-797`).

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Amount bounds | `amountCents`/`amount_cents` optional (defaults to payable); safe-integer, `0<amt≤wagesPayable` else `VALIDATION_ERROR` with original state (`labor-payroll.ts:35-50`) | source-verified | Pass — caller amount bounded by persisted payable, never creates wages |
| Partial payments | `remaining = wagesPayable-amt`; due day/year + assessed penalty preserved while `remaining>0`; cleared (`overdueDays=0`, due stamps dropped) at zero (`:138-163`). `LabourState` has exactly these fields (`engine/labor.ts:129-142`) so reconstruction drops nothing | source-verified | Pass |
| Premium | `workersCompPremiumCents(round(amt * coveredShare))` posted as separate insurance line (`:84-137`); covered share derived from worker seams + settled pay (`:63-93`). Partial calls price premium linearly on amounts paid | source-verified | Pass |
| Night settlement | `settleWorkerPay(next, failedPay>0?failedPay:undefined)` with `failedReviewWithholdingCents` (`engine/labor.ts:436-454`, only writer `verifyTask` per `:349-355` doc/sync); settled amount accrues to `wagesPayable`, withheld escrowed as `withheldPayCents` + notice (`labor-system.ts:1217-1239`) | source-verified | Pass |
| 7-day deadline / late penalty | `payrollPenaltyNight` posts **incremental** `cumulative(overdueDays) − payrollPenaltyAssessedCents` and stamps assessed total (`payroll-night.ts:100-157`) — retry-safe, no double post within the leg | source-verified | Pass |
| Once-only wage debit | Handler decrements `wagesPayableCents` synchronously with the ledger legs (`labor-payroll.ts:102-168`); a repeat call for the same amount fails the `≤wagesPayable` bound once remaining is reduced | source-verified (arithmetic) | Pass |
| Union/advice block | `unionRepLabourBlock` refusal returns specific code + enabling tool before posting (`:51-62`) | source-verified | Pass |

## Notes

- The due-day *stamping* site (first Night with an unpaid bill) was not
  re-derived in this audit; the deadline constant, overdue counter fields
  (`engine/labor.ts:138-141`), and the incremental penalty consumer are
  verified. Recorded as a trace limit, not a finding.
- Payroll late penalty + unfiled-filing follow-up share `payrollPenaltyNight`
  but are separate ledgers above; only the latter is F1.

## Stage verdict: Functional (source-level)

Partial payments, withholding, premium, deadline compounding, and once-only
settlement are all live and bounded by persisted state. Runtime not probed.
