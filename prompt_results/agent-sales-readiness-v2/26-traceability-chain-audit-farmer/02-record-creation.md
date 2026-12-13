# Stage 2 - Record creation

Question: call `recordChainAudit`; is it exposed and does it mutate a durable record?

## Evidence chain

- Engine: `src/farmbench/engine/chain-audit.ts#recordChainAudit` (`chain-audit.ts:117-191`). It validates the chain/duty exists (`:127-131`), rejects an `evidenceTool` not published for that duty (`:132-137`), derives the status from state (`:138-146`), replaces a same chain/duty/year/day row or appends one (`:147-182`), caps retention at `MAX_CHAIN_AUDIT_RECORDS` (`:34-37`, `:186`) and stamps `lastAuditYearIndex/Day` (`:187-188`).
- Status authority: `dutyEvidenceFor` (`:100-114`) looks for a completed work order whose operation equals the duty id or is in the duty's `toolNames`. A caller cannot record `complete` without that evidence; `waived` requires a non-empty note (`:139-143`).
- Tool: `record_chain_audit` in `src/farmbench/tools/registry/foundation.ts:1140-1210` validates ids against `LIFECYCLE_CHAINS`/`allDuties`, normalizes the status and calls the engine.
- Automatic writers also exist: `registry-apiary-harvest.ts:373`, `registry-livestock-followups.ts:126, 355, 465, 781, 838, 887, 944`, `value-added-processing.ts:938`.

## What works

The tool exists, persists bounded records in `state.chainAudit`, and refuses caller-invented evidence: status is derived from completed work, not from the request.

## What is broken or missing

- **The tool reports the requested status, not the stored one.** `foundation.ts:1198-1206` returns `{ status, record }` where `status` is the local requested value; `recordChainAudit` may have stored `missing` (no evidence, or a waiver without a note). The agent sees `status: 'complete'` while `record.status` is `'missing'`.
- A failed record write returns code `OK` with an unchanged report, so the agent must diff `record` against `status` to notice.
- `recordChainAudit` silently returns the same state for an unknown chain/duty or unpublished evidence tool (`chain-audit.ts:131, 136`); the tool pre-validates, but other engine callers do not.

## Agent impact

The agent can believe a duty is recorded complete when it is not, and later see the chain still "missing".

## Fix

Return the persisted record's status: `status: recorded.chainAudit?.records?.at(-1)?.status ?? 'missing'`, and add a `recorded: boolean` flag. Have `recordChainAudit` throw or return a typed failure instead of silently returning `state`.
