# Stage 6 - Evidence

## Scope

`record_chain_audit`, `get_chain_audit`, `verify_field` and `file_log_entry`: records
must be validated against real duties and completed work, missing evidence must be
priced or surfaced, and audit credit must reach an actual outcome rather than a
notice alone.

## Trace

- **Chain audit.** `recordChainAudit` (`engine/chain-audit.ts:115`) validates the
  chain/duty through the tool wrapper against `allDuties()`
  (`registry/foundation.ts:1096-1128`), then derives evidence with
  `dutyEvidenceFor` (`chain-audit.ts:97-112`). That helper accepts any logged action
  matching a duty tool name, or a completed work order whose operation matches the
  duty. A caller-supplied `evidenceTool` not in `duty.toolNames` makes the engine
  return the unchanged state (`:130-135`), while the tool wrapper still returns
  `OK` with the last chain-audit record (`foundation.ts:1143-1153`).
- **Verification.** `verify_field` requires a prior `complete` work order
  (`registry/scheduler.ts:640-663`), derives the check kind from the operation, and
  de-duplicates an already-recorded check (`:703-720`).
  `evaluateVerificationCheck` (`engine/verification.ts:264`) with state supplied
  requires a retained log row bound to the checked work-order id
  (`:305-315`), so a hand-typed action cannot clear a record check.
  `recordVerificationOutcome` prices the rework and settles the clean-audit credit
  (`verification.ts:796-837`).
- **Log filing.** `file_log_entry` validates action length, optional work-order
  binding (`UNKNOWN_WORK_ORDER`, `WORK_ORDER_ACTION_MISMATCH`, `ALREADY_FILED`) and
  appends a bounded row (`engine/operations-log.ts:199-246`).
- **Priced gaps.** `missingRecordCostCents` caps re-filing cost at 5,000c
  (`operations-log.ts:49-56`); `operationsLogAlerts` surfaces due rows in
  observation (`:310-322`); `cleanAuditCreditCents` pays 5,000c only when
  `verificationFieldsFor().auditReady` is true (`verification.ts:846-918`) and is
  consumed by `recordVerificationOutcome` and `scoreFarmRun`
  (`engine/scoring.ts:952-981`).

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `record_chain_audit` | foundation entry, `M/A/E` | foundation dispatcher | appends/replaces audit row (bounded 64) | none | `chainAudit.records[]` | `get_chain_audit` | none | `src/farmbench/engine/chain-audit.ts#recordChainAudit` | source-verified | Exposed pass; Effective partial |
| `get_chain_audit` | foundation entry, phase `*`, readOnly | `chainAuditReport` | none | none | reads audit rows | rows/summary/`traceable` | none | `src/farmbench/engine/chain-audit.ts#chainAuditReport` | source-verified | Exposed pass |
| `verify_field` | scheduler entry, `M/A/E` | scheduler handler | records verification outcome, rework, possible credit | none | `extendedSystems.verification` | reasons, finding, rework hours | rework cost; clean-audit credit | `src/farmbench/engine/verification.ts#evaluateVerificationCheck`; `#recordVerificationOutcome` | source-verified | Exposed pass; Executed pass |
| `file_log_entry` | documents entry, `M/A/E` | `fileOperationsLog` | appends bounded row | none | `operationsLog[]` | `get_records_status` | none | `src/farmbench/engine/operations-log.ts#fileOperationsLog` | source-verified | Exposed pass |

## Gate assessment

- **Exposed/Reachable/Executed:** pass.
- **Effective:** partial. Verification is strict: with state it insists on a
  work-order-bound log row. Chain-audit evidence is weaker: `dutyEvidenceFor`
  accepts an unbound agent log entry (`chain-audit.ts:105-111`), so
  `file_log_entry` with a duty tool name and no `workOrderId` can satisfy a
  "complete" audit row. Two evidence authorities disagree on what counts as proof
  (FS38-M1 in the records audit; same seam). The wrapper also reports `OK` for a
  rejected `evidenceTool` and echoes the requested status even when the engine
  stored `missing` (`foundation.ts:1129-1153`), so a caller can believe a row was
  accepted when it was not (FS37-M5).
- **Observable and recoverable:** partial - `get_chain_audit` shows the stored
  status; the write response is misleading.
- **Settled and durable:** pass - audit rows are bounded to 64, the clean-audit
  credit is settled once per year and posted to the ledger, and
  `assertVerificationState` rejects a credit that disagrees with the gate
  (`state/invariants-extra.ts:1893-1932`).
- **Repeatable and economical:** not established.
