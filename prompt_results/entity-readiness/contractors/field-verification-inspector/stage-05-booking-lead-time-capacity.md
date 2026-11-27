# Stage 5: Booking, lead time and capacity

Checks idempotency, integer rework hours and whether capacity is bound.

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
| Exact source symbols | `verification.ts#verificationKey`; `tools/registry/scheduler.ts:770-790#verify_field`; `engine/scheduler/capacity.ts#capacityResourcesForState` |

## Stage-specific reality

`verificationKey(workOrderId, checkKind, yearIndex, day)` dedupes same-day repeats (`verification.ts:659-683`); `reworkHours` are integers returned by the evaluator and summed (`verification.ts:807-810`). The handler creates a work order with id `WO-...-V`, reserves it with machine `machineId` or literal `STANDALONE-AUDIT`, then activates/advances/completes it synchronously in the tool call (`scheduler.ts:770-790`) — M-1. No `capacityResourcesForState` or `operatorQualifiedForOperation` check gates that synthetic order.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Same-day idempotency and integer rework hours | verification.ts:659-683,807-810 | source-verified | full |
| Synthetic work order bypasses capacity | scheduler.ts:770-790 | source-verified | defect — M-1 |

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

M-1

## Stage verdict

No invented inspector capacity, but the check work order is not capacity-bound like normal field work.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
