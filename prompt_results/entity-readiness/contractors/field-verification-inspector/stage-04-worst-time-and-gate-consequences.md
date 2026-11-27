# Stage 4: Worst time and gate consequences

Checks that stale/bad work fails rather than silently passing and cannot be backdated.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `verify_field` (order 16, domain `scheduler`, phase M/A/E) in `tools/registry/scheduler.ts#schedulerToolEntries`; `verify_ecosystem_credits` (order 124, domain `ecosystem_markets`, phase '*') in `tools/registry/advanced-systems.ts`. |
| Exported schema | `verify_field` has a hand-written closed schema with `checkKind`/`check_kind`/`check` enum over all eight kinds, work-order ids, zone, machine/operator and caller reading overrides; `verify_ecosystem_credits` requires `recordId` and admits fieldId/loggedActions/practice. |
| Registration / availability | Both names registered once; `TOOL_BY_NAME` duplicate guard; no livestock-only prerequisite. |
| Handler | `src/farmbench/tools/registry/scheduler.ts#verify_field` invokes `src/farmbench/engine/verification.ts#evaluateVerificationCheck` and `recordVerificationOutcome`; ecosystem tool invokes `verifyEcosystemCreditsFromState`. |
| Engine mutation | Records an outcome on `extendedSystems.verification.outcomes`, creates/completes a `*-V` work order, prices rework/follow-ups, and may pay the clean-audit credit with a ledger posting. |
| Scheduler / Night caller | `priceMissingRecord` posts a `labor`/`cash` entry at check time; `advanceProcessingNight` and other night passes consume verification-adjacent seams; verification itself is synchronous in the tool handler. |
| Persisted state / invariants | `extendedSystems.verification.outcomes`, `traceabilityCreditCents`, `creditSettlementYearIndex`; `assertVerificationState` validates and enforces credit-vs-gate agreement (`invariants-extra.ts:1812`), reached from `assertStateInvariants`. |
| Observation / alert | `verificationFieldsFor` publishes checks/issues/missingRecords/reworkHours/auditReady; `get_records_status` exposes the credit; observations surface operations-log gaps. |
| Ledger / NAV settlement | `recordVerificationOutcome` posts 5,000c `cash` debit / `other_income` credit when all gates are clean and `creditSettlementYearIndex` is unset (`verification.ts:740-772`); rework costs post through `priceMissingRecord` and follow-up handlers. |
| Exact source symbols | `verification.ts#verificationKey#verificationOutcomeFor#currentVerificationOutcomes`; `tools/registry/scheduler.ts#verify_field` |

## Stage-specific reality

A low machine condition, low skill or wet bin yields ISSUE_FOUND with specific reasons and rework hours (`verification.ts:276-570`). `verificationKey` includes year and day (`verification.ts:659-665`), so a check cannot be backdated to a passing day. `verificationOutcomeFor` finds the same-day record and the handler returns it instead of re-running. A re-run on a later day can supersede the latest-per-(workOrder,checkKind) view and unlock the credit (H-1).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Bad work fails with rework hours | verification.ts:276-570 | source-verified | full |
| Same-day idempotency and no backdating | verification.ts:659-683 | source-verified | full |
| Later PASS supersedes earlier ISSUE for credit | verification.ts:685-694,815-821 | source-verified | defect — H-1 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | partial |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

H-1

## Stage verdict

Guard paths fail safely, but the credit gate can be reopened by re-running a check.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
