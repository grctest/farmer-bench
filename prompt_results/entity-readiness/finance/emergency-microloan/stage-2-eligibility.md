# Stage 2 - Eligibility

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Gate

`emergencyMicroDistressReason(state)` (`credit.ts`) returns the first distress reason:
`NEGATIVE_CASH` (cash < 0 or negativeCashDays > 0), `LOAN_DEFAULT` (defaultedLoanId),
`MANDATORY_PAYMENT_FAILURE`, `INSOLVENT` (insolventDays > 0), `AT_CREDIT_LIMIT` (debt at the
operating line and cash < 10% of it), else null.

The `request_emergency_micro` handler (`registry/finance.ts`) validates a positive safe
amount, caps it, then calls the predicate. A null reason returns `NOT_ELIGIBLE` with
`reason: 'NO_DISTRESS'` and `enablingTool: 'get_insolvency_status'`; nothing is posted.

## Assessment

A solvent farm with positive cash, no default, no mandatory-payment failure, no insolvent
days and headroom on the line cannot draw. The gate is state-derived and cannot be forged by
a caller argument (there is no caller distress flag). A farm that is merely cash-poor but
positive is not eligible unless at the credit limit; that is a policy choice, not a defect.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Distress predicate is state-derived | `credit.ts#emergencyMicroDistressReason` | source-verified |
| Solvent farm is refused | handler 554-566 | source-verified |
| Refusal posts nothing | return before `requestEmergencyMicro` | source-verified |

## Verdict

Fully functional.
