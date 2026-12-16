# Stage 6 — Failure modes

**Verdict: partially functional.** Night closure, withholding and notices work; the recorded review outcome is not consumed by rankability.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_delegation_status`, `get_task_queue`, `get_worker_performance`, `get_upcoming_obligations` | source-verified |
| Reachable | pass | failure states are persisted and readable | source-verified |
| Executed | pass | `advanceDelegationNight` (580) closes overdue tasks, fails closed critical unreviewed work, records `PASS`/`ISSUE_FOUND` with source `delegation` | source-verified |
| Effective | partial | those outcomes feed `delegationVerificationTelemetry`, but the attempt manifest never passes `delegatedReview` to rankability (HD-1) | source-verified |
| Observable | pass | notices for failed review, pay withholding, `enablingTool` on recoverable alerts | source-verified |
| Settled/durable | pass | withheld pay escrow; performance EWMA once per task id; year-boundary retention `retireSettledTaskAssignments` | source-verified |

## Trace

- Engine: `advanceDelegationNight` (`delegation.ts:580`), `nightAutoVerify` (474), `recordVerificationOutcome` (`verification.ts:752`, source `delegation`), `delegationVerificationTelemetry` (722), `advanceWorkerPerformanceNight` (`worker-performance.ts:270`).
- Rankability: `verificationRankabilityConsequence` (`rankability.ts:58`) is called from `shouldExcludeFromRanking` (71) with `record.delegatedReview ?? record.verification`; `season/attempt.ts:602` constructs the record with only `outcome` and `failureClass`.
- Recovery: `assign_task`/`delegate_work_order` reassignment, urgent hiring; rejection codes are non-destructive.
- Symbols: `VERIFICATION_EXCLUSION_REASON` = `UNVERIFIED_DELEGATED_WORK`.

## Notes

D-01 remains open: blind trust (auto-verify everything, never review) stays rankable because no field-level delegation telemetry reaches the ranking record, even though the telemetry exists in state. Urgency premiums are visible (`hiringCostCents` surge data) but the cover hire is an ordinary hire.
