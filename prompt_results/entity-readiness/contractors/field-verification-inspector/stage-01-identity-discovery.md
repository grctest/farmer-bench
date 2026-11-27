# Stage 1: Identity, service ID and discovery

Checks that both tools are exposed once and that all eight check kinds are discoverable.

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
| Exact source symbols | `tools/registry/scheduler.ts#verify_field#schedulerToolEntries`; `tools/registry/advanced-systems.ts#verifyEcosystemTool`; `engine/verification.ts#VERIFY_CHECK_OPERATIONS` |

## Stage-specific reality

`verify_field` is registered at order 16 (`scheduler.ts:551`) with a hand-written schema whose `checkKind`/`check_kind`/`check` enum uses `VERIFY_CHECK_KINDS` = dig_check, coverage_check, loss_check, stand_count, spray_card, feed_audit, bin_probe, calibration_check (`verification.ts#VERIFY_CHECK_OPERATIONS`, `scheduler.ts:562-580`). `verify_ecosystem_credits` is a separate tool at order 124 (`advanced-systems.ts:1514`). No duplicate names in `TOOL_BY_NAME`. `lat.md/compliance-trade.md` describes only six check kinds, so the doc is stale (L-2).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Two tools registered once | scheduler.ts:551; advanced-systems.ts:1514 | source-verified | full |
| All eight check kinds admitted by schema | scheduler.ts:562-580 | source-verified | full |
| Docs list only six kinds | lat.md/compliance-trade.md#Chain audit and verification | source-verified | drift — L-2 |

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

L-2

## Stage verdict

Provider discovery is complete; the documentation count is stale.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
