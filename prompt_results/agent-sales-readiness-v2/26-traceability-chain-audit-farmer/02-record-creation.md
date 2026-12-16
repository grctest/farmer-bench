# Stage 2 — Record creation

Question: call `recordChainAudit`; is it exposed and does it mutate a durable record?

## What works

- **source-verified** `record_chain_audit` is a registered tool
  (`src/farmbench/tools/registry/foundation.ts:1189`) and writes through
  `recordChainAudit` into `state.chainAudit.records`, preserving `lastAuditYearIndex`/`lastAuditDay`
  (`src/farmbench/engine/chain-audit.ts:117-191`).
- **source-verified** The record is durable and bounded: `MAX_CHAIN_AUDIT_RECORDS` keeps the newest
  rows (`chain-audit.ts:32-35`, `:178`), same-day duplicates for a chain/duty are replaced rather
  than appended (`chain-audit.ts:149-176`).
- **source-verified** Status is state-derived: `recordChainAudit` downgrades a requested `complete`
  to `missing` unless `dutyEvidenceFor` finds a completed work order matching the duty's operation
  or tool names (`chain-audit.ts:98-147`). A `waived` status requires a non-empty note.
- **source-verified** Other live writers: apiary harvest (`registry-apiary-harvest.ts:373`),
  livestock follow-ups (`registry-livestock-followups.ts:128,357,467,789,849,898,955`) and
  value-added processing (`value-added-processing.ts:1109`).

## What is broken

- **source-verified** The tool result echoes the caller-requested `status`, not the persisted one:
  `data: { ..., status, record: recorded.chainAudit?.records?.at(-1) }`
  (`foundation.ts:1205-1213`). Calling with `status: 'complete'` and no evidence returns
  `status: 'complete'` while `record.status` is `'missing'`. The read tool is truthful, but an agent
  that trusts the top-level field believes a false record was filed.

Fix: echo `record.status` (and a `requestedStatus`) instead of the raw request.
