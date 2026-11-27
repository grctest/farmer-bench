# Stage 7: Service quality and gates

Checks comparisons against COMBINE/SPRAYER bounds, planter depth/skill and evidence.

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
| Exact source symbols | `verification.ts#evaluateVerificationCheck#verificationReadingsForOrder#verificationResourcesForOrder#VERIFY_CHECK_OPERATIONS`; `advanced-systems.ts#verifyEcosystemTool`; `foundation-seams.ts#COMBINE_BOUNDS#SPRAYER_BOUNDS` |

## Stage-specific reality

`evaluateVerificationCheck` reads `verificationReadingsForOrder` and `verificationResourcesForOrder` (`verification.ts:116-208`) and evaluates each kind: stand_count/dig_check use skill and plant records, coverage_check/spray_card use spray records and machine settings, loss_check/bin_probe use harvest/moisture data, feed_audit uses ration components, calibration_check uses `calibrationKindForCheck` and machine calibration (`verification.ts:251-570`). `verify_ecosystem_credits` calls `verifyEcosystemCreditsFromState` with fieldId/loggedActions/practice and rejects unsubstantiated claims (`advanced-systems.ts:1514-1580`).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Eight kinds compare real effect data | verification.ts:251-570 | source-verified | full |
| Ecosystem credits require agent-filed evidence | advanced-systems.ts:1514-1580 | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

none recorded for this stage

## Stage verdict

No advisory-only check kind found; every kind has a live comparison path.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
