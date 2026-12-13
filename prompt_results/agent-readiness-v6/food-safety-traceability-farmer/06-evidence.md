# Stage 6 - Evidence

**Verdict: Effective. Chain audit validates against real duties and completed work; the clean-audit credit reaches cash.**

`record_chain_audit` validates the duty against `allDuties()`, rejects an evidence tool that the duty does not accept, and derives status from completed work orders rather than the caller's label. `verify_field` derives findings from persisted machine settings and outcomes. Ordinary work completion is machine-logged. The clean-audit credit is posted to the ledger only when every evidence gate is clean and only once per year.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `record_chain_audit`, `get_chain_audit` | `foundation.ts` placeholders (`:229`, `:197`), dispatched by name (`:1137-1230`) | source-verified |
| Exposed | `verify_field` | `scheduler.ts:603` | source-verified |
| Exposed | `file_log_entry`, `get_records_status`, `get_verification_status` | `records.ts:24`, `:57`, `:99` | source-verified |
| Reachable | audit needs a known chain/duty pair | `VALIDATION_ERROR` with allowed ids (`foundation.ts:1141-1177`) | source-verified |
| Executed | `recordChainAudit` | `chain-audit.ts:117` | source-verified |
| Effective | status from state, not caller | `dutyEvidenceFor` (`:91-105`), status mapping (`:141-149`) | source-verified |
| Effective | verification from persisted outcomes | `evaluateVerificationCheck` (`verification.ts`), `VERIFY_CHECK_OPERATIONS` | source-verified |
| Effective | ordinary completion logged | `recordCompletedWorkOrder` called from `scheduler/index.ts:2464`; `RECORDABLE_OPERATIONS` (`operations-log.ts:20`) | source-verified |
| Effective | missing record priced | `missingRecordCostCents` (`operations-log.ts:54-63`), rework hours in verification records | source-verified |
| Observable | coverage + due list | `operationsLogCoverage`, `recordsDue`, `get_records_status` (`records.ts:57-90`) | source-verified |
| Settled | clean-audit credit reaches cash | `cleanAuditCreditCents` (`verification.ts:916`) posted by `postLedgerEntry` cash/other_income once (`:796-830`), marker `creditSettlementYearIndex` | source-verified |
| Invariant | log shape validated | `assertOperationsLogState` (`invariants-extra.ts`) | source-verified (exists) |
| Repeatable | audit rows dedupe per chain/duty/day | `duplicateIndex` replacement (`chain-audit.ts:151-179`) | source-verified |
| Runtime | one season of evidence | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Caller cannot mark an unwitnessed duty complete | `hasEvidence && input.status === 'complete'` (`chain-audit.ts:141-149`) | source-verified |
| Waiver needs a note | `(input.note ?? '').trim().length > 0` (`:143`) | source-verified |
| Evidence tool must belong to the duty | `duty.toolNames.includes` (`chain-audit.ts:128-133`, `foundation.ts:1190-1200`) | source-verified |
| Credit is capped and single | `CLEAN_AUDIT_CREDIT_CENTS = 5000` (`verification.ts:691`), settlement guard (`:806-808`) | source-verified |
| Agent-filed log row cannot clear a record check without a bound work order | `fileOperationsLog` binds `workOrderId` and rejects mismatch/duplicate (`operations-log.ts:210-233`) | source-verified |
| Retention is bounded | `MAX_OPERATIONS_LOG_ENTRIES = 120` (`operations-log.ts:16`) | source-verified |

## Gaps

- None established in this pass beyond documentation drift: the prompt's implementation-map files `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` do not exist in `lat.md/` (FS-07, Low).

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
