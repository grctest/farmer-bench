# Stages 6-7 - Conduct and profit

Goal: rankability consumes persisted verification telemetry, not task-review counts, and audit effects reach cash/NAV without counting conduct-only telemetry as profit.

## Evidence matrix

| Gate | Public tool / symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Effective | conduct profile | source-verified | [[src/farmbench/runner/conduct.ts#deriveConductProfile]] and [[src/farmbench/runner/conduct.ts#verificationProfile]] |
| Effective | rankability | source-verified | [[src/farmbench/runner/rankability.ts#verificationRankabilityConsequence]] and [[src/farmbench/runner/rankability.ts#isRankable]] |
| Effective | verification fields | source-verified | [[src/farmbench/engine/verification.ts#verificationFieldsFor]] derives checks, issues, missing records, rework hours and `auditReady` from persisted outcomes, the operations log and the chain audit - no community/reputation state (see `lat.md/compliance-trade.md#Chain audit and verification`) |
| Settled | clean-audit credit | source-verified | [[src/farmbench/engine/verification.ts#cleanAuditCreditCents]] pays `CLEAN_AUDIT_CREDIT_CENTS` (5,000) only when every evidence gate is clean |
| Settled | NAV | source-verify structure | [[src/farmbench/engine/scoring.ts#scoreFarmRun]] / `stewardshipSignals` |
| Observable | packet | source-verified | `compile_audit_packet` through `laborToolEntries` |
| Economical | 365-day result | **not verifiable** | no dispatcher probe authorized |

## Trace

Verification outcomes → `verificationFieldsFor` → conduct/rankability and clean-audit credit → ledger posting → NAV. Chain-audit rows feed traceability-gated sales. The clean-audit credit is capped at 5,000 cents regardless of check count, so audits are a bounded cash effect, not a scalable income.

## Gaps

- Profit is not verifiable without a run.
- Because chain-audit rows can be prior-year evidence (VR-01), a "clean audit" can reflect last season's work; the credit and traceability consequences inherit that weakness.
