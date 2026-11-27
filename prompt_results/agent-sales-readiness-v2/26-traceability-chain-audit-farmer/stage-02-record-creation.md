# Stage 2: Record creation

**Auditor question.** Call recordChainAudit; is it exposed and does it mutate a durable record?

## Design claim

A recorded duty should persist and change downstream traceability state.

## Source-verified evidence

`engine/chain-audit.ts#recordChainAudit` (`:115-189`) validates chain/duty ids and evidence tool, derives `status` from `dutyEvidenceFor` (`:97-112`) so a caller cannot self-certify, dedupes by year/day/duty, retains 64 rows, and stamps `lastAuditYearIndex`/`lastAuditDay`. Dispatcher exposure: `tools/registry/foundation.ts:900`; also written by `tools/livestock/registry-livestock-followups.ts:118,326,434,709,766,815,872` and `registry-apiary-harvest.ts:332`.

## Runtime / artifact evidence

Source-verified caller chain; not dispatcher-probed in the seed-1 year.

## Verdict

**WORKS — exposed, evidence-derived and durable.**

## Fix

None.

