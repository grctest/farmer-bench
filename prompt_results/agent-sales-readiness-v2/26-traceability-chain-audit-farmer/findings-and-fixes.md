# Findings and fixes - 26 traceability chain audit

Severity is agent-readiness impact. Every finding cites a file/symbol chain; no runtime probe was run in this batch.

## Medium

### M1 - Chain audit is not year-scoped
- Evidence: `src/farmbench/engine/chain-audit.ts#chainAuditReport` takes the latest record per chain/duty with no `yearIndex` filter (`chain-audit.ts:44-48`), although records carry `yearIndex`/`day` (`:155-176`).
- Impact: a duty completed last season still reads `complete`, so `traceable` (`:89-98`) can stay true without current-year work; the honey donation gate (`community.ts:398`) and the clean-audit credit (`verification.ts:917`) inherit the stale pass.
- Fix: filter to `record.yearIndex === state.clock.yearIndex` (or expose `statusThisYear` beside lifetime status), and re-audit annually.

### M2 - `record_chain_audit` reports the requested status, not the stored one
- Evidence: `src/farmbench/tools/registry/foundation.ts:1198-1206` returns the local `status`; `recordChainAudit` may have stored `missing` when evidence was absent or a waiver had no note (`chain-audit.ts:138-146`). The tool returns code `OK` either way.
- Impact: the agent believes a duty is recorded complete while the chain still reports it missing.
- Fix: return `record.status` and a `recorded` flag; surface `missing` as a non-OK code or a warning.

### M3 - Failed residue results are permanent and the repair hint is wrong
- Evidence: `withPersistedResidueResults` stamps the result (`food-safety.ts:355-373`); re-test returns the persisted value (`food-safety.ts:211`; `food-safety-residue-lab.ts:109-125`). `lotConsumptionBlock` names `record_chain_audit` as the enabling tool (`food-safety.ts:875-882`), but no tool writes lot origin fields (only lot-creation sites: `registry-livestock.ts:2028`, `animal-care.ts:1476-1481`, `hire-contractor.ts:663`, `work-order-planting`).
- Impact: one premature or unlucky screen permanently blocks the lot, and the suggested remedy cannot fix the cause.
- Fix: add a bounded lineage-repair tool and one paid re-test after lineage changes (or when the prior failure was `FOREIGN_MATTER`); name the real enabling tool per missing origin field.

### M4 - Lineage has no effect on the primary grain sale
- Evidence: spot and forage sales pass `requireTraceability: residueTestRequired(lot.productId)` (`markets-tool-sell-spot.ts:417-426`; `markets.ts:737-745`), and grain products are not residue-tested (`food-safety.ts#residueTestRequired`). `settledLotPriceCents` (`market-sale-paths.ts:474-710`) has no traceability term.
- Impact: for grain, the whole lineage/custody tech tree is cosmetic on cash; it only matters for animal products, finished goods and donation.
- Fix: if intended, document it; if not, add a bounded state-derived traceability factor to the grain settlement (never a caller argument).

## Low

### L1 - One farm-global `traceable` boolean, and waivers never satisfy it
- Evidence: `chainAuditTraceable` requires `complete === total` (`chain-audit.ts:94-98`); `waived` rows are counted separately (`:74-82`) and never make it true. `neighbourSaleBlock` uses the farm boolean for a specific honey lot (`community.ts:398`).
- Impact: one unrelated missing duty blocks the honey outlet, while a lawfully waived duty also blocks it.
- Fix: scope relevance to the lot/chain, and decide explicitly whether waivers satisfy traceability (with the waiver note as evidence).

### L2 - `traceabilityComplete` is an unexplained boolean and keeps legacy string origins
- Evidence: `food-safety.ts:388-411`; the string `origin` branch (`:408`) never expires, despite the docstring saying typed references are the rule.
- Impact: the agent cannot tell which field is missing, and a legacy string is treated as fully traceable.
- Fix: return a structured result with missing fields, and migrate then remove the string branch.

### L3 - Duty evidence is timeless and entity-agnostic
- Evidence: `dutyEvidenceFor` accepts any completed work order whose operation equals the duty id or is in `duty.toolNames` (`chain-audit.ts:100-114`), with no year or herd/field binding.
- Impact: an unrelated operation in another year can justify a `complete` duty.
- Fix: bind evidence to the record's year and to the relevant entity when the duty is entity-scoped.
