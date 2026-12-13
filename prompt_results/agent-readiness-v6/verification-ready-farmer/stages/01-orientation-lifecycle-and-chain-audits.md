# Stages 1-3 - Orientation, lifecycle duties and chain audits

Goal: discover duty windows and missing rows before Night; execute the tools each duty names; persist bounded chain-audit evidence that `get_chain_audit` reports per duty.

## Evidence matrix

| Gate | Public tool / symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Exposed | `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue`, `get_observation` | source-verified | registered in `w3ReadToolEntries`, `observabilityToolEntries`, `foundationToolEntries` |
| Exposed | `record_chain_audit` | source-verified | foundation.ts:228-234 (chains domain) |
| Executed | chain/duty validation | source-verified | foundation.ts:1140-1172 rejects unknown ids with `VALIDATION_ERROR` and allowed-id lists |
| Executed | evidence-tool validation | source-verified | foundation.ts:1178-1189 rejects an evidence tool not published for the duty |
| Effective | status authority | source-verified | [[src/farmbench/engine/chain-audit.ts#recordChainAudit]] only accepts `complete` when `dutyEvidenceFor` finds a completed matching work order; `waived` needs a note |
| Durable | bounded rows | source-verified | `MAX_CHAIN_AUDIT_RECORDS` is at least 2x the duty count; rows are replaced per duty/day and sliced |
| Observable | report | source-verified | [[src/farmbench/engine/chain-audit.ts#chainAuditReport]] publishes the latest row per duty, counts and `traceable` |

## Trace

`get_lifecycle_duties` → [[src/farmbench/engine/lifecycle-chains.ts#allDuties]] and [[src/farmbench/engine/lifecycle-chains.ts#chainTimeCostMinutes]]. The agent executes the named domain tool, then files `record_chain_audit` → validation → `recordChainAudit` → persisted `chainAudit.records` + last audit day → `get_chain_audit`/[[src/farmbench/engine/chain-audit.ts#chainAuditReport]] → `chainAuditTraceable` consumed by traceability-gated sales.

## Gaps

- The report takes each duty's **latest record across all years** and `dutyEvidenceFor` accepts any completed order of the operation, so a prior year's completion keeps this year traceable (VR-01).
- The handler echoes the requested status, not the persisted status, when evidence downgrades `complete` to `missing` (VR-02).
