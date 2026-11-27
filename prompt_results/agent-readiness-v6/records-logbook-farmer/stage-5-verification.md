# Stage 5: Verification — records-logbook farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

`verify_field`, `record_chain_audit`, `get_chain_audit`, `get_records_status`; checks consuming persisted work/log evidence, priced rework, registry-validated duties and real audit credit.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `schedulerToolEntries` (`verify_field`), `foundationToolEntries` (`record_chain_audit`, `get_chain_audit`) | source-verified |
| Provider schema / fallback | Duty/field ids registered | source-verified |
| Dispatcher validation | Duties validated against `engine/lifecycle-chains.ts#allDuties` | source-verified |
| Handler | `engine/verification.ts#evaluateVerificationCheck`, `#recordVerificationOutcome`, `#verificationFieldsFor`; `engine/chain-audit.ts#recordChainAudit` | source-verified |
| Engine mutation | `loggedActionsFor` and `operationsLogCoverage` feed findings; `missingRecordCostCents` caps rework at 5,000 cents | source-verified |
| Scheduler / Night caller | `verify_field` invoked through the scheduler tool; Night does not re-verify | source-verified |
| Persisted state / invariants | Verification outcomes retained; `assertOperationsLogState` | source-verified |
| Observation / alert | `get_records_status` and chain-audit reads expose evidence status | source-verified |
| Ledger / NAV / scoring | `engine/verification.ts#cleanAuditCreditCents` reaches `scoring.ts#scoreFarmRun` | source-verified |

## Positive path

A completed, logged duty verifies cleanly and audit credit reaches NAV.

## Negative / guard path

Missing evidence yields a priced rework finding; invalid duty names are rejected; coverage false gaps (M-38-2) can misreport readiness.

## Exact source citations

- `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `#recordVerificationOutcome`, `#verificationFieldsFor`, `#cleanAuditCreditCents`
- `src/farmbench/engine/chain-audit.ts#recordChainAudit`
- `src/farmbench/engine/lifecycle-chains.ts#allDuties`, `#chainTimeCostMinutes`
- `src/farmbench/engine/operations-log.ts#loggedActionsFor`, `#operationsLogCoverage`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No new defect; audit credit reaches a real scoring outcome. Coverage truth limitations from stages 1 and 3 propagate here.
