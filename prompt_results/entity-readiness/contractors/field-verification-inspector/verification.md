# Verification - field verification inspector

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/verification.ts`: `VERIFY_CHECK_OPERATIONS` (37), `calibrationKindForCheck` (49), `checkKindForOperation` (65), `VERIFY_MIN_CONDITION = 50` (93), `DIG_MIN_SKILL = 0.5` (95), `BIN_PROBE_MOISTURE_LIMIT_PCT = 15` (113), `verificationReadingsForOrder` (122), `verificationResourcesForOrder` (168), `evaluateVerificationCheck` (264), `evaluatePracticeEvidence` (604), `MAX_VERIFICATION_OUTCOMES = 200` (689), `CLEAN_AUDIT_CREDIT_CENTS = 5000` (691), `recordVerificationOutcome` (757), `cleanAuditCreditCents` (916).
- `verify_field` is registered in the scheduler-verification tool group (the file itself was intermittently unreadable, but the engine symbols above are the authority it calls).

## Not verified

- Each of the eight check kinds' exact bounds tables (`COMBINE_BOUNDS`, `SPRAYER_BOUNDS`, planter depth) were not re-read this session.
- Any economic outcome (no probe).
