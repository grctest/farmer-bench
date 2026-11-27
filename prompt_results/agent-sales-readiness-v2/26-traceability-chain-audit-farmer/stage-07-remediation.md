# Stage 7: Remediation

**Auditor question.** Can the agent repair custody gaps before sale and recover the value?

## Design claim

An untraced lot should have an actionable enabling tool.

## Source-verified evidence

`registry-livestock-sales.ts:604-608` returns `enablingTool:'manage_livestock action:inspect'`; `food-safety.ts#lotConsumptionBlock:461-470` returns `enablingTool:'record_chain_audit'`; `market-system.ts#lotSaleBlock:1169` returns `enablingTool:'sample_lot'`. `sample_lot` (`markets-specialty.ts:653`) and `file_log_entry` (`tools/registry/foundation.ts`) persist the missing evidence, and `recordChainAudit` re-evaluates status from that evidence.

## Runtime / artifact evidence

Source-verified enabling-tool chain; no remediation dispatcher probe was executed.

## Verdict

**WORKS — enabling tools are published and the repair mutates durable state.**

## Fix

None.

