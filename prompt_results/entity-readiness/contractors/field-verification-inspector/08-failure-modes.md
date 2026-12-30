# 08 — Cancellation, penalties and failure modes

**Stage verdict: Partial.** Rejections are specific and pre-state-change for most guard paths. `ISSUE_FOUND` has a defined outcome record and rework hours, but its rework path is not actionable for most kinds, the stand_count follow-up causes an invariant rejection that rolls back the check (FVI-02), and a failed ecosystem claim locks the record for the year (FVI-11).

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `verify_field` codes/handler; `verify_ecosystem_credits` handler | source-verified |
| Reachable | Pass | All failure paths reachable from normal state (missing work order, bad kind, out of service, exhausted operator, missing evidence) | source-verified |
| Executed | Partial | Most guards return before mutation; stand_count issue succeeds in logic but its state fails invariants and is rejected by dispatcher | source-verified (no runtime probe) |
| Effective | Partial | `ISSUE_FOUND` → notice + rework hours + kind-specific charges/docks; no cancel/refund tool; no rework completion writer (FVI-06); later-day repeats re-charge (FVI-08) | source-verified |
| Observable and recoverable | Partial | Rejection codes are specific (`UNKNOWN_WORK_ORDER`, `WORK_ORDER_NOT_COMPLETE`, `ZONE_NOT_FOUND`, `VALIDATION_ERROR`, `UNKNOWN_ID`, `MACHINE_OUT_OF_SERVICE`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `OVER_CAPACITY`); `get_verification_status`/notices report outcomes; recoverable rework path missing for most kinds | source-verified |
| Settled and durable | Partial | Failed preconditions leave state unchanged; successful outcomes persist; stand_count failure loses the outcome; ecosystem rejection persists year lock | source-verified |
| Repeatable and economical | Partial | Re-run same day idempotent; later days re-charge penalties; no credit mint on failure | source-verified |

## Trace

- **Rejection codes / guards.** 
  - unknown prior → `UNKNOWN_WORK_ORDER`; not complete → `WORK_ORDER_NOT_COMPLETE`
  - zone mismatch → `ZONE_NOT_FOUND`; unknown check kind → `VALIDATION_ERROR` with `validCheckKinds`
  - non-standalone: unknown machine → `UNKNOWN_ID`; condition ≤ 0 or out of service → `MACHINE_OUT_OF_SERVICE`
  - missing/unknown operator → `NO_OPERATOR`; fatigue ≥ 90 → `OPERATOR_EXHAUSTED`
  - capacity refusal → `OVER_CAPACITY` with `enablingTool: 'end_phase'`
  - unknown field → `UNKNOWN_FIELD`
  - invariant failure → `VALIDATION_ERROR` with reason `INVARIANT_VIOLATION` (dispatcher)
  - ecosystem: `UNKNOWN_RECORD`, `UNKNOWN_PROGRAM`, `PROGRAM_CONFLICT`, `REJECTED` (with `reasons: ['invalid_evidence']` etc.)
- **ISSUE_FOUND consequences.** Notice `NOTICE-VERIFY-<verifyId>`; `reworkHours: 1`; missing record → `priceMissingRecord` (ledger debit labor / credit cash, up to 5,000¢ + wellbeing hours); stand_count → re-plant order (invalid); spray_card → neighbour `-5` standing + complaint; feed_audit → 1,500¢ plateau; bin_probe → 5% value cut on matching crop lots; calibration_check → 5,000¢ recalibration ledger charge.
- **Actionable rework path.** Only `stand_count` tries to create a follow-up order; it is rejected by invariants (FVI-02). Other issue kinds leave the agent to find enabling tools (`repair_machine`, re-calibrate, etc.) without a persisted rework record; the clearing predicate has no writer (FVI-06).
- **Failed path cannot mint credit.** `auditReady` requires `outcomes.every(PASS)`; `ISSUE_FOUND` also sets `openIssue`; `cleanAuditCreditCents` returns 0. No charge-without-result path for pre-state rejections; the stand_count path is rejected atomically by dispatcher.
- **Cancellation.** No cancellation tool. Re-running same day returns the recorded outcome; a check cannot be "cancelled" without doing it.
- **Ecosystem failure.** A missing-evidence call returns `REJECTED` and stamps `status: 'rejected'` for the year; retry with evidence in the same year is refused (`record_not_active`) (FVI-11).
- **Findings.** FVI-02, FVI-06, FVI-08, FVI-11.
- **Runtime status.** Not re-probed.
