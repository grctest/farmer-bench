# Stage 5: Verification — records-logbook-farmer

## Stage verdict

Partially functional (findings/rework real; evidence string-trust gap — source-verified)

## Scope

`verify_field`, `record_chain_audit`, `get_chain_audit`, `get_records_status`: checks consume persisted work/log evidence, missing-record rework priced, duties validated against the published registry, clean-audit credit affecting an outcome.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `verify_field` (`scheduler`, M/A/E), `record_chain_audit`/`get_chain_audit` (`foundation`, M/A/E/*), `get_records_status` | source-verified |
| Provider schema / fallback / aliases | Handlers read `checkKind`, `fieldId`, `chainId`, `dutyId`, `status`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/schema/idempotency; unknown duty/chain returns `VALIDATION_ERROR` with allowed ids | source-verified |
| Handler | `evaluateVerificationCheck`, `recordVerificationOutcome`, `recordChainAudit`; `withAutoRecordedWorkOrders` backfill | source-verified |
| Engine mutation | Checks emit `missing_record:<action>`, `worn_machine`, calibration findings with priced rework; clean checks set audit-ready state | source-verified |
| Scheduler / Night caller | No Night re-evaluation; verification is synchronous at the tool call | source-verified |
| Persisted state / invariants | Verification outcomes bounded; `assertOperationsLogState` validates log records | source-verified |
| Observation / alert | `get_chain_audit`, `get_records_status` and `buildObservation` expose completeness and enabling tools | source-verified |
| Ledger / NAV / scoring | `cleanAuditCreditCents` reaches `stewardshipSignals.cleanAuditCreditCents` in `scoreFarmRun` | source-verified |

## Positive path

A clean `verify_field` on completed work emits no finding and contributes clean-audit credit; a missing log emits a priced finding and rework.

## Negative / guard path

An unknown `dutyId` is rejected; a filed `action:'plant'` currently satisfies `missing_record:plant` without work (M-38-2).

## Exact source citations

- src/farmbench/engine/verification.ts#evaluateVerificationCheck#recordVerificationOutcome#cleanAuditCreditCents
- src/farmbench/tools/registry/foundation.ts#recordChainAudit

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-38-2 (Medium)** — Evidence action is not bound to completed work.
