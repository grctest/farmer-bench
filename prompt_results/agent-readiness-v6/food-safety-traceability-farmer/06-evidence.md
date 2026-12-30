# Stage 6 — Evidence

## Scope

`record_chain_audit`, `get_chain_audit`, `verify_field`, and `file_log_entry`; verify records are validated against real duties and completed work, missing evidence is priced or surfaced, and audit credit reaches an actual outcome rather than a notice alone.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `get_chain_audit`/`record_chain_audit` in `foundationToolEntries`; `verify_field` in `schedulerToolEntries`; `file_log_entry` in `recordsToolEntries`. |
| Reachable | Pass (source-verified) | All admitted; `verify_field` requires a completed prior work order. |
| Executed | Pass (source-verified) | `recordChainAudit`, `evaluateVerificationCheck`, `fileOperationsLog` all run synchronously; `recordCompletedWorkOrder` called from `src/farmbench/engine/scheduler/index.ts`. |
| Effective | Partial (source-verified) | `recordChainAudit` rejects `complete` without evidence and validates duty ids, but duty-evidence matching only supports `plant`/`spray`/`harvest` (plus value-added production) — most duties cannot be evidenced from work and must be waived; the tool response echoes the requested status (F-03). `recordCompletedWorkOrder` is live on the work-order completion path. |
| Observable | Pass (source-verified) | `get_chain_audit` rows + summary + `traceable`; `get_records_status` coverage/due; `get_verification_status` unmet prerequisites. |
| Settled/durable | Pass (source-verified) | `cleanAuditCreditCents` (5,000c) posted once to `cash`/`other_income` when `auditReady` flips true; `verification.creditSettlementYearIndex` prevents re-posting. |
| Repeatable | Pass (source-verified) | Idempotent chain records by chain/duty/year; bounded log (120) and outcome caps. |

## Complete trace

1. **`record_chain_audit`** (`src/farmbench/tools/registry/foundation.ts`, handled in `invokeE2`, engine `src/farmbench/engine/chain-audit.ts#recordChainAudit`):
   - validates `dutyId` against `allDuties()`, `chainId` against `LIFECYCLE_CHAINS`, and optional `evidenceTool` against `duty.toolNames` (else `VALIDATION_ERROR` with allowed ids).
   - `recordChainAudit` recomputes `status`: `waived` requires a note; `complete` is downgraded to `missing` unless `dutyEvidenceFor(state, chainId, dutyId)` is true; otherwise `missing`.
   - `dutyEvidenceFor` accepts a completed work order whose `operation === dutyId` or is in `duty.toolNames`, or the value-added production evidence (a live batch with lineage inside the season or a bound operations-log row).
2. **`get_chain_audit`** → `chainAuditReport(state)`: rows for each chain/duty (latest record), summary complete/missing/waived/total, `lastAuditYearIndex/Day`, `traceable = complete === total && total > 0`.
3. **`verify_field`** (`src/farmbench/tools/registry/scheduler.ts`): requires a matching completed work order (else `UNKNOWN_WORK_ORDER` / `WORK_ORDER_NOT_COMPLETE`), builds a verification outcome via `evaluateVerificationCheck` (`src/farmbench/engine/verification.ts#evaluateVerificationCheck`). With `state` supplied it derives `auditReadings`, `loggedActions` and `effectData` from persisted state (`verificationEvidenceForState`); a required record must be a bound operations-log row for the checked work-order id. Outcome is recorded through `recordVerificationOutcome`.
4. **`file_log_entry`** (`src/farmbench/tools/registry/records.ts` → `operations-log.ts#fileOperationsLog`): recordable actions (`plant`, `spray`, `fertilize`, `harvest`, `till`) require a completed work order (`NO_WORK_EVIDENCE` otherwise); else a free-text non-recordable note is allowed; bounded to 120 retained entries.
5. **Ordinary work completion logging:** `src/farmbench/engine/scheduler/index.ts` calls `recordCompletedWorkOrder(next, progressed.order)` on completion, and `withAutoRecordedWorkOrders` backfills derived entries at a scheduler seam. `autoLogEntryForWorkOrder` emits `workOrderId`-bound entries for recordable operations only.
6. **Missing evidence pricing:** `src/farmbench/engine/operations-log.ts#missingRecordCostCents` (2h × 1,500c/h, capped 5,000c) is exposed for costing; `operationsLogCoverage` returns a bounded 0–100% over the last 120 recordable orders; `operationsLogAlerts` surfaces gaps in `buildObservation`.
7. **Audit credit to a real outcome:** `recordVerificationOutcome` computes `cleanAuditCreditCents(next)`; only when it equals 5,000 and was previously 0 and not yet settled does it post `cash`/`other_income` once and stamp `creditSettlementYearIndex`. `verificationFieldsFor(state).auditReady` requires outcomes > 0, zero missing records/issues, 100% operations-log coverage and `chainAuditReport.traceable`.
8. **Persisted state and invariants:** `state.chainAudit.records`, `state.extendedSystems.operationsLog`, `state.extendedSystems.verification`; validated by `assertStateInvariants` and `assertOperationsLogState` (`src/farmbench/engine/state/invariants-extra.ts`).
9. **Observation/alert:** `buildObservation` calls `operationsLogAlerts`; verification alerts expose unmet prerequisites; `get_verification_status` reports `cleanAuditCreditCents`.
10. **Evidence class:** source-verified.

## Defects

- **F-03 (Medium):** `dutyEvidenceFor` matches work-order `operation` strings against public tool names. Of the published duties only `plant`, `spray`, `harvest` (crop-season) and the value-added production duty can ever be satisfied by completed work; duties such as `soil-test`, `fertilize` (`fertilise_field`), `dry-store`, `sell`, `milk`, `cool`, `health-withdrawal`, `sell-or-dump`, apiary and most livestock-herd duties have no matching operation. They remain `missing` and `chainAuditReport.traceable` (hence the clean-audit credit) is reachable only by filing `waived` records with notes. In addition, the `record_chain_audit` response returns the caller's requested `status` (e.g. `complete`) even when `recordChainAudit` persisted `missing`; only the nested `record` shows the downgraded truth.

## Stage verdict

**Partially functional.** Evidence records are validated and priced, and the clean-audit credit posts to cash, but the duty-evidence mapping and the response status echo weaken the evidence loop.

