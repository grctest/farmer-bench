# Stage 8 - Evidence and settlement

## Ledger and score evidence (source-verified)

- Payroll accrual and withholding settle into `labour.wagesPayableCents` and `worker.withheldPayCents` in the Night labor pass (`labor-system.ts:1130-1180`; `labor.ts:364-406`).
- Finance posts the late-payroll penalty and other obligations after labor (`finance-system.ts:175`, `payroll-night.ts` consumers of `labourManagement`).
- Delegation failures persist verification outcomes (`delegation.ts:496-518`) and are counted by `delegationVerificationTelemetry` (`verification.ts:727-742`).
- The conduct profile carries `verification` counts (`conduct.ts:319-345`, `:423`) and the score/NAV is computed by `scoring.ts` (`scoreRunAtStop` consumers).
- Rankability policy consumes `outcome`, `failureClass`, `excludedFromRanking`, `delegatedReview`/`verification` (`rankability.ts:76-101`).

## What is not proven here

- No fixed-seed 365-day run was executed in this batch, so a full-season reconciliation of the ledger, payroll and score is **not re-probed**. The evidence above is the call graph, not runtime output.
- The unreviewed-critical ranking exclusion is not wired at the attempt level (F1), so a season with unreviewed critical work would still rank despite the policy helper.

## Verdict

The Night order and fail-closed payroll/performance consequences are functional and observable; the missing link is attempt-level rankability telemetry.
