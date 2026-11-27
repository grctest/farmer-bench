# Stage 8: Cancellation, penalties and failure modes

Checks re-running/cancelling is non-destructive and ISSUE has an actionable rework path.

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
| Exact source symbols | `verification.ts#verificationOutcomeFor#recordVerificationOutcome`; `scheduler.ts#verify_field`; `scheduler-verification.ts#priceMissingRecord` |

## Stage-specific reality

There is no cancel tool for a verification outcome; re-running the same day returns the persisted result (`verification.ts:669-683`), and a later re-run records a new outcome rather than deleting history. Rejection codes include UNKNOWN_FIELD, UNKNOWN_ID, NO_OPERATOR, ZONE_NOT_FOUND and `MISSING_RECORD_REFILE`/`VERIFY_ISSUE` (`scheduler.ts:760-860,849-856`). Rework pay accrues to the named worker (`scheduler.ts:814-837`); missing records are priced by `priceMissingRecord` (`scheduler-verification.ts`). A failed check cannot pay the credit.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Non-destructive re-run and specific codes | verification.ts:669-683; scheduler.ts:760-860 | source-verified | full |
| Failed check cannot mint credit | verification.ts:815-827 | source-verified | full |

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

Recovery is rework-based and non-destructive.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
