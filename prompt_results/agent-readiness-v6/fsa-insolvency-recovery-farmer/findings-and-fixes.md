# Findings and fixes — the FSA insolvency-recovery farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **FSA-01 (was Medium) — RESOLVED.** A provider-visible, read-only `get_insolvency_status` tool now exists in `financeToolEntries` (`tools/registry/finance.ts:1396-1442`, in `TOOL_REGISTRY`). It wraps `bankruptcyReason` + `terminalSettlementPayout` and returns `liquidationOrder`, `recoveredCents`, `dischargedCents`, `remainingDebtCents`, `payoutCents`, `advisoryOnly:true`, neutral while solvent. The strategy is now agent-operable at the read level; the dated "only harness `terminalSettlementPosting`" premise is stale.

## Still open

**None remain.** No findings remain. Evidence chain: `insolvencyRecovery`/`liquidationPriority`/`debtDischarge` (`engine/fsa.ts`) and `terminalSettlementPayout` (`engine/scoring.ts`) have both the harness caller (`season/attempt.ts#terminalSettlementPosting`) and the new public read tool. Design note (not a finding): the prompt expects creditor-class ordering, while current source and `lat.md/information-programs.md#Insolvency and support` order asset classes — documented behavior, not a defect.

