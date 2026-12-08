# Verification - field verification inspector

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/verification.ts`: `VERIFY_CHECK_OPERATIONS` (37), `calibrationKindForCheck` (49), `checkKindForOperation` (65), `VERIFY_MIN_CONDITION = 50` (93), `DIG_MIN_SKILL = 0.5` (95), `BIN_PROBE_MOISTURE_LIMIT_PCT = 15` (113), `verificationReadingsForOrder` (122), `verificationResourcesForOrder` (168), `evaluateVerificationCheck` (264), `evaluatePracticeEvidence` (604), `MAX_VERIFICATION_OUTCOMES = 200` (689), `CLEAN_AUDIT_CREDIT_CENTS = 5000` (691), `recordVerificationOutcome` (757), `cleanAuditCreditCents` (916).
- `verify_field` is registered in `schedulerToolEntries` at `src/farmbench/tools/registry/scheduler.ts:604` (order 16); `scheduler-verification.ts` holds only the priced missing-record helper (`priceMissingRecord`, scheduler-verification.ts:23-75).

## Not verified

- Each of the eight check kinds' exact bounds tables (`COMBINE_BOUNDS`, `SPRAYER_BOUNDS`, planter depth) were not re-read this session.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified: all fourteen verification.ts line numbers in the list above (exact), the eight-kind list (`VERIFY_CHECK_KINDS`, foundation-seams.ts:60-69), the six-of-eight `VERIFY_CHECK_OPERATIONS` mapping (verification.ts:37-46), the `verify_field` registration (scheduler.ts:604), the clean-audit credit gate (`auditReady`, verification.ts:904-917) and the once-per-run settlement marker (verification.ts:805-838), and the ecosystem-credit evidence path (`ecosystemEvidenceValid`, ecosystem-markets.ts:200-226).
Could not re-verify: per-kind bounds tables and any runtime outcome - no dispatcher probe was authorized, so runtime is not re-probed (a fixed run would be seed 42, `realism_v1`, "standard diversified farm", 365 days).
Queries used: grep `VERIFY_CHECK_KINDS`, `VERIFY_CHECK_OPERATIONS`, `verify_field`, `STANDALONE`, `lastMachineId`, `completeWorkOrder`, `loggedWorkOrderIdsFor`, `evaluatePracticeEvidence`; reads of scheduler.ts (verify_field handler), verification.ts, work-orders.ts (completeWorkOrder), operations-log.ts and ecosystem-markets.ts.
Evidence-class summary: all enhancement findings are **source-verified**; none is runtime-probed or committed-artifact.
Doc drift observed (not editable here): `lat.md/compliance-trade.md:65` says "the six check kinds", while `VERIFY_CHECK_KINDS` publishes eight (foundation-seams.ts:60-69); six is the count of kinds with a mapped field operation.
Findings: NEW-01 (Medium) missing-record binding uses the latest complete order; NEW-02 (Medium) the verified work's own machine/operator is never graded; NEW-03 (Medium) standalone audits bypass capacity.
