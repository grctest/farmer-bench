# Findings and fixes — the ecosystem-credit stacking farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **Program-authority wave — RESOLVED.** Certification enrolment confirmation/`certificationEvidenceCorroborated`, FSA day-137 check, CRP Night rental and persisted default consequences (`credit.ts#recordLoanDefaultConsequences`) are live; the verify tool binds caller `fieldId`/`loggedActions`/`practice` to operations-log rows.

## Still open

### F101-01 — High — one filed action can earn three credits

**source-verified.** `requiredActionsForPractice` (`engine/ecosystem-markets.ts:210-215`) maps any practice without 'spray'/'ipm'/'harvest' to `['plant']`, so cover-crop, nutrient-management and habitat-strip all require `plant`. Verification only requires a filed action on the field, so one `plant` entry can substantiate all three program records; `verifyEcosystemCreditsFromState` has no cross-program guard.

**Fix (exact symbol):** give each catalog practice a distinct required-action set in `src/farmbench/engine/ecosystem-markets.ts#requiredActionsForPractice` and add a per-field per-year cross-program guard in `verifyEcosystemCreditsFromState`.

**Positive regression:** enroll/verify one program with its mapped action and assert one credit payment; **Negative regression:** attempt three programs from one plant entry and assert the second/third are rejected.

### F101-02 — Medium — no evidence recency check

**source-verified.** `PracticeEvidenceRecord` (`engine/verification.ts`) carries only `action`/`targetId`/`filedByAgent`; `evaluatePracticeEvidence` has no clock, so a prior-year operations-log entry can back a current-year verification. `verifyEcosystemCreditsForYear` dedupes per year but never checks recency.

**Fix (exact symbol):** carry `yearIndex`/`day` on `src/farmbench/engine/verification.ts#PracticeEvidenceRecord` and require same-year evidence in `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`.

**Positive regression:** file and verify a practice in year 1 and assert PASS; **Negative regression:** reuse the year-1 entry in year 2 without new evidence and assert rejection.

### F101-03 — Low — shape-only verification path

**source-verified.** `verifyEcosystemCreditsForYear` (`engine/ecosystem-markets.ts`) calls `ecosystemEvidenceValid(input.evidence, input.record)` without `state`, so the helper accepts hand-built evidence; only the live `...FromState` path pre-checks with state.

**Fix (exact symbol):** require a `state` parameter in `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` (or remove the shape-only call).

**Positive regression:** verify through the live tool with real agent-filed evidence and assert PASS; **Negative regression:** call the helper with synthetic `practiceVerified`/`loggedActions` and assert rejection.

