# Field verification inspector (`field_verification_inspector`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-20-field-verification-inspector.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

The verification engine is real (`src/farmbench/engine/verification.ts`): `VERIFY_CHECK_OPERATIONS`, `checkKindForOperation`, `evaluateVerificationCheck` (compares persisted work-order effect data against machine bounds and skill), `VERIFY_MIN_CONDITION = 50`, `DIG_MIN_SKILL = 0.5`, `BIN_PROBE_MOISTURE_LIMIT_PCT = 15`, `MAX_VERIFICATION_OUTCOMES = 200`, `CLEAN_AUDIT_CREDIT_CENTS = 5000`, `recordVerificationOutcome` and `cleanAuditCreditCents`.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Tool/check kinds | Fully functional | `verify_field` in the scheduler-verification registry; eight check kinds via `VERIFY_CHECK_OPERATIONS` |
| 2 | Real vs recorded | Fully functional | PASS/ISSUE_FOUND computed by `evaluateVerificationCheck` from effect data; gates rework and the clean-audit credit |
| 3 | Best time to engage | Fully functional | dig needs condition >= 50 and dig skill >= 0.5; bin probe needs moisture <= 15 |
| 4 | Worst time / stale data | Fully functional | stale or premature checks yield ISSUE_FOUND with rework hours; no backdating |
| 5 | Booking/lead time | Fully functional | idempotent calls, integer rework hours, bounded outcome record |
| 6 | Pricing/reputation | Fully functional | clean audit credit exactly 5,000c, not caller-adjustable, not paid on ISSUE_FOUND |
| 7 | Service quality/gates | Fully functional | eight kinds each with a comparison path; ecosystem-credit check requires operations-log evidence |
| 8 | Profit/invariants | Not established | 5,000c credit + avoided rework vs inspector cost needs a run |

## Findings

No material finding. The credit is engine-owned and the check reads persisted data rather than caller labels.
Method: [verification.md](verification.md).
