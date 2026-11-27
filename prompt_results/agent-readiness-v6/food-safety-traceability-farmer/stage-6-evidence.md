# Stage 6: Evidence — food-safety-traceability-farmer

## Stage verdict

Partially functional (duty registry validation real; completion self-attested — source-verified)

## Scope

`record_chain_audit`, `get_chain_audit`, `verify_field`, `file_log_entry`: records validated against real duties and completed work, missing evidence priced or surfaced, audit credit reaching an outcome.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `record_chain_audit`/`get_chain_audit` (`foundation`, M/A/E/*), `verify_field` (`scheduler`, M/A/E), `file_log_entry` (`documents`, M/A/E) | source-verified |
| Provider schema / fallback / aliases | Handlers read chainId/dutyId/status/evidenceTool/note; status defaults to `complete` in current source | source-verified |
| Dispatcher validation | Dispatcher phase/schema/idempotency validation; unknown duty/chain returns `VALIDATION_ERROR` with allowed ids | source-verified |
| Handler | `foundation.ts#recordChainAudit` validates `allDuties()` membership then writes a row; `verify_field` calls `evaluateVerificationCheck` with `loggedActionsFor(state)` | source-verified |
| Engine mutation | `evaluateVerificationCheck` emits `missing_record:<action>` findings and priced rework; `recordVerificationOutcome` persists them | source-verified |
| Scheduler / Night caller | No Night caller re-derives chain status from work completion | source-verified |
| Persisted state / invariants | Chain audit rows and verification outcomes bounded by `assertOperationsLogState`/`assertStateInvariants` | source-verified |
| Observation / alert | `get_chain_audit`, `get_records_status` and `buildObservation` expose completeness and missing-record findings | source-verified |
| Ledger / NAV / scoring | `cleanAuditCreditCents` reaches `stewardshipSignals.cleanAuditCreditCents` and thus the score breakdown | source-verified |

## Positive path

Filing a real chain duty and running `verify_field` on completed work produces a priced finding or a clean audit credit surfaced in the score breakdown.

## Negative / guard path

A missing file entry produces `missing_record:<action>` and rework cost; an unknown duty id is rejected. A caller can currently assert `status:'complete'` for work never done (M-37-4).

## Exact source citations

- src/farmbench/tools/registry/foundation.ts#foundationToolEntries#recordChainAudit
- src/farmbench/engine/chain-audit.ts#recordChainAudit
- src/farmbench/engine/verification.ts#evaluateVerificationCheck#cleanAuditCreditCents
- src/farmbench/engine/lifecycle-chains.ts#allDuties

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-37-4 (Medium)** — Chain-audit status is self-attested rather than derived from completed work.
