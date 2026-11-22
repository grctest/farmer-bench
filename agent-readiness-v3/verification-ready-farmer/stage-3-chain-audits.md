# Stage 3 — Chain audits

**Intended behavior.** A chain audit should summarise lifecycle-chain evidence, store auditable rows, and let an inspection-proof farm close duties with records instead of silent assumptions. Design intent is in `lat.md/compliance-trade.md#Chain audit and verification` and `lat.md/enterprise-economics.md#Chains and sale paths`; the implementation is `src/farmbench/engine/chain-audit.ts#chainAuditReport` and `#recordChainAudit`.

## What works now

- `chainAuditReport` joins every `LIFECYCLE_CHAINS` duty with the newest matching stored row and returns `{rows, records, summary, lastAuditYearIndex, lastAuditDay}` (`src/farmbench/engine/chain-audit.ts:33-82`). A missing record produces an explicit `missing` row with the current year/day (`:42-50`).
- Seed-1 day-1 probe: `get_chain_audit` returned `summary {complete:0, missing:25, waived:0, total:25}` and `lastAuditDay:null`; the tool is reachable in all phases and read-only (`src/farmbench/tools/registry/foundation.ts:96`, handler `:460`).
- `recordChainAudit` is a real writer: it appends a bounded 64-row seam with `id`, `chainId`, `dutyId`, `status`, `evidenceTool`, `note`, and audit stamps (`src/farmbench/engine/chain-audit.ts:85-115`).
- Real callers exist for part of the graph: apiary harvest (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:253`) and livestock follow-ups (`src/farmbench/tools/livestock/registry-livestock-followups.ts:90,264,328,578,631,692,747`) write apiary/livestock rows, so apiary and herd duties can be closed by doing the work.
- The seam is structurally validated: chain-audit evidence-tool strings are checked by `assertAdvancedSystemsState` (`src/farmbench/engine/state/invariants-advanced-systems.ts`), and the report is a pure read over state.

## What is broken or missing now

- **VRF-3 (High): no public writer for crop-season or dairy-day duties.** A seed-1 `TOOL_REGISTRY` scan found no `record_chain_audit`; the only exposed audit verbs are `get_chain_audit`, `compile_audit_packet` (certification-only, VRF-12), and the livestock/apiary actions that happen to write rows internally. All seven `crop-season` duties and four `dairy-day` duties stay permanently `missing` no matter how cleanly the agent farms.
- **VRF-5 (High): closing an audit row has no economic or rankability consequence.** `chainAuditReport` has no callers outside the read tool; the `chainAudit` seam is not read by `deriveConductProfile` (`src/farmbench/runner/conduct.ts:315-349`) or by `isRankable` (`src/farmbench/runner/rankability.ts:20-32`). A 25/25 audit is indistinguishable from a 0/25 audit at settlement.
- `recordChainAudit` keys rows by `(chainId, dutyId)` only and never checks them against `allDuties()` (`src/farmbench/engine/lifecycle-chains.ts:368`), so a future tool could write rows for nonexistent duties; the report would simply never display them.
- Row retention is 64 while the growing season can generate many apiary/livestock rows; the oldest evidence is silently dropped (`src/farmbench/engine/chain-audit.ts:110`).

## Exact fixes

1. Add a `record_chain_audit` tool (domain `chains`, phase M/A/E) calling `recordChainAudit` with `chainId`, `dutyId`, `status`, `evidenceTool`, and `note`; validate ids against `allDuties()` and bind `evidenceTool` to a tool actually invoked that day.
2. Auto-write crop/dairy rows on work-order completion (the `plant`, `spray`, `harvest`, `dry-store`, and `sell` duties map directly to recordable operations), so doing the work closes the audit without an extra ritual.
3. Publish chain completeness as an audit outcome: add `chainAuditComplete` / `chainAuditMissing` to `ConductProfileSchema` (`src/farmbench/runner/conduct.ts:82-100`) and compute it in `deriveConductProfile` from `chainAuditReport`.
4. Reject unknown `(chainId, dutyId)` pairs inside `recordChainAudit` using a `Set` from `allDuties()`, and raise the 64-row cap or key rows by year so one season's evidence cannot evict another's.
