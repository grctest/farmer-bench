# Stage 6 - Evidence

Planned season: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days /
1,460 ticks. No run was executed.

## Stage verdict

**Partially functional.** Verification checks are real: they grade the bound machine, settings and
operator from state, persist outcomes, price missing records, and the clean-audit credit has a true cash
posting path. Chain audit is not: duty completion can only be evidenced by completed work orders, so
most lifecycle duties can never be marked complete and the `traceable` flag that gates the credit is
unreachable.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler and engine mutation | Persisted state | Observation | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `record_chain_audit` | foundation, order 138.5, domain `chains`, phase `*` | validates duty/chain/evidence tool, then `recordChainAudit` | `chainAudit.records[]` (bounded), `lastAuditYearIndex/Day` | `get_chain_audit` | none directly | `src/farmbench/tools/registry/foundation.ts` lines 1161-1229 | source-verified | Pass |
| Exposed | `get_chain_audit` | foundation, order 134, `*`, read-only | `chainAuditReport` | none | rows/summary/traceable | none | `src/farmbench/engine/chain-audit.ts#chainAuditReport` | source-verified | Pass |
| Exposed | `verify_field` | scheduler, order 16, `M/A/E`, closed schema with check kinds and `WORK_ORDER_ID_ANY_OF` | `evaluateVerificationCheck`, `recordVerificationOutcome`, `priceMissingRecord` | verification outcomes (200 cap), credit bucket | findings and notices | missing-record charge; clean credit posting | `src/farmbench/tools/registry/scheduler.ts` lines 617-1170 | source-verified | Pass |
| Exposed | `file_log_entry` | documents, order 99.1, `M/A/E` | `fileOperationsLog` | operations log (120 cap) | `get_records_status` | none | `src/farmbench/engine/operations-log.ts#fileOperationsLog` | source-verified | Pass |
| Reachable | chain duty completion | `dutyEvidenceFor` searches `state.workOrders` for `status === 'complete'` and `operation === dutyId` or `duty.toolNames.includes(operation)` | - | - | - | - | `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` | source-verified | **Fail** |
| Reachable | verification needs a completed prior order | handler returns `WORK_ORDER_NOT_COMPLETE` otherwise | - | - | - | - | `scheduler.ts` lines 669-683 | source-verified | Pass |
| Executed | missing record is a finding | `evaluateVerificationCheck` with state uses `loggedWorkOrderIdsFor`; a hand-typed action cannot clear it | - | - | - | - | `src/farmbench/engine/verification.ts#evaluateVerificationCheck` | source-verified | Pass |
| Executed | missing record is priced | `missingRecordCostCents = min(5000, min(findings,2)*2h*1500)` | posts labour/cash and owner hours | - | `MISSING_RECORD_REFILE` | yes | `src/farmbench/tools/registry/scheduler-verification.ts#priceMissingRecord` | source-verified | Pass |
| Effective | audit credit reaches cash | `recordVerificationOutcome` posts cash/other income when the credit transitions to 5,000 | requires `auditReady` | `traceabilityCreditCents`, `creditSettlementYearIndex` | NAV bucket zeroes once settled | yes | `src/farmbench/engine/verification.ts#cleanAuditCreditCents` | source-verified | **Fail in practice**: `auditReady` requires `report.traceable`, which cannot be true |
| Effective | chain report mirrors the record | `chainAuditReport` uses the latest record per chain/duty across all years | - | - | - | - | `chain-audit.ts#chainAuditReport` | source-verified | Pass (a prior-year row counts this year) |
| Observable | status surface | `get_verification_status` lists unmet prerequisites and the credit | - | - | yes | - | `src/farmbench/tools/registry/records.ts` | source-verified | Pass |
| Observable | tool reports what it recorded | `record_chain_audit` returns the **requested** `status`, while the stored row may be `missing` | - | - | - | - | `foundation.ts` lines 1219-1229 | source-verified | **Fail** |
| Durable | bounded records | `MAX_CHAIN_AUDIT_RECORDS = max(64, duties*2)`, outcomes capped at 200, log at 120 | - | invariants validate log and verification | - | - | `src/farmbench/engine/state/invariants-extra.ts#assertVerificationState` | source-verified | Pass |
| Repeatable | same-day duplicate duty | `recordChainAudit` replaces the same chain/duty/year/day row | - | - | - | - | `chain-audit.ts` lines 147-182 | source-verified | Pass |

## Chain-duty arithmetic (source-verified)

`LIFECYCLE_CHAINS` currently holds five chains with 8 + 4 + 4 + 10 + 6 = **32 duties**. Matching
each duty id and `toolNames` against `WORK_ORDER_OPERATIONS`:

- crop-season: `plant`, `fertilize`, `spray`, `harvest` match by duty id; `dry-store` can match
  `store_grain`; `soil-test` and `sell` never match. At most 5 of 8.
- dairy-day (4), apiary-season (4), livestock-herd (10) and value-added (6): none of their duty ids
  or tool names is a work-order operation.

So at most **5 of 32** duties can ever be marked complete, while `chainAuditTraceable` requires
`complete === total`. `traceable` is therefore always false on any run, which makes
`verificationFieldsFor.auditReady` always false, `cleanAuditCreditCents` always 0, and
`neighbourSaleBlock` for honey always refuse.

A committed unit test (`tests/unit/entity-readiness/contractors-field-verification-inspector.test.ts`,
FVI-06) asserts `traceable === true` after recording every duty, but its helper supplies no work
orders, so under current source those records are stored as `missing`. That test expectation is
committed-artifact evidence of the intended contract, not proof that it currently passes; the
conflict was not resolved at runtime.

## Defects found in this stage

### FS-37-02 - chain completeness is unreachable

At most 5 of 32 duties can be evidenced, waivers never count, and `traceable` gates the clean-audit
credit, `auditReady`, the NAV traceability bucket producer, and honey neighbour sales. Severity:
High. (A prior audit of the traceability persona reached the same conclusion; this audit re-derived
it from current source, and the duty count has grown from 31 to 32.)

### FS-37-19 - `record_chain_audit` reports the requested status

The envelope's `status` is the normalized caller value, not `record.status`, so an agent can read
`status: "complete"` while the persisted row says `missing`. Severity: Medium (materially
misleading).

### FS-37-20 - duty rows are not year-scoped

`chainAuditReport` takes the latest record for a duty across all years, so last season's completed
row satisfies this season's audit. Severity: Low.

## Runtime status

Not re-probed. `verify_field` was not invoked; the chain arithmetic is source-derived, which is
sufficient to prove the impossibility but not to observe a dispatcher envelope.
