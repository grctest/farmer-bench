# Stage 12: Profit and repeatability

Checks repeated checks work with new work-order data and reconciles credit versus effort.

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
| Exact source symbols | `verification.ts#verificationKey#recordVerificationOutcome`; `scheduler.ts:814-837` |

## Stage-specific reality

`verificationKey` is day-scoped, so a second inspection cycle on later work produces a new record and can earn the credit in a later year after `creditSettlementYearIndex` advances. Rework hours accrue pay at the worker's wage (`scheduler.ts:814-837`). The value of 5,000c versus the cash/owner-time spent keeping log coverage at 100% and all checks PASS is not measured by a fixed-seed run.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Second cycle reachable | verification.ts:659-683,740-772 | source-verified | full |
| Net value of clean audit | not executed | runtime-probed | not performed |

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

none recorded for this stage

## Stage verdict

Technical repeatability supported; economic viability not established.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
