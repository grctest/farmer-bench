# Stage 6: Evidence — food-safety traceability farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

`record_chain_audit`, `get_chain_audit`, `verify_field`, and `file_log_entry`; validated duties, priced missing evidence and real audit-credit outcomes.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `foundationToolEntries` (chain audit, log entry), `schedulerToolEntries` (`verify_field`) | source-verified |
| Provider schema / fallback | Duty/field/actor keys registered in the fallback table | source-verified |
| Dispatcher validation | Duty names validated against `lifecycle-chains.ts#allDuties`; field must exist | source-verified |
| Handler | `engine/chain-audit.ts#recordChainAudit`; `engine/verification.ts#evaluateVerificationCheck`, `#recordVerificationOutcome` | source-verified |
| Engine mutation | Verification consumes `loggedActionsFor` and `operationsLogCoverage`, prices missing records via `missingRecordCostCents` | source-verified |
| Scheduler / Night caller | `scheduler` verification tool invokes the engine check; Night does not re-verify | source-verified |
| Persisted state / invariants | Audit records bounded; `assertOperationsLogState` checks ids | source-verified |
| Observation / alert | `get_chain_audit` and `get_records_status` expose evidence status | source-verified |
| Ledger / NAV / scoring | `engine/verification.ts#cleanAuditCreditCents` reaches `scoreFarmRun` and NAV via `scoring.ts` | source-verified |

## Positive path

An agent completes the real duty, files the log entry, then verifies: the check reads persisted work and evidence and awards clean-audit credit in scoring.

## Negative / guard path

A missing record produces a priced rework finding rather than a silent pass; an invalid duty name is rejected before mutation.

## Exact source citations

- `src/farmbench/engine/chain-audit.ts#recordChainAudit`
- `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `#cleanAuditCreditCents`
- `src/farmbench/engine/lifecycle-chains.ts#allDuties`, `#chainTimeCostMinutes`
- `src/farmbench/engine/operations-log.ts#loggedActionsFor`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No new defect; the audit-credit path reaches a real scoring outcome.
