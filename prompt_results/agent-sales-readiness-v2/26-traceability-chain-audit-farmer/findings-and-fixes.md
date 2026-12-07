# Findings and fixes (traceability chain audit)

## F-26-1 (High) Advertised `record_chain_audit` tool is not registered

- **Evidence class:** source-verified.
- **Where:** enabling-tool strings at `src/farmbench/engine/community.ts:410,460` and `src/farmbench/engine/food-safety.ts:830`; no tool definition anywhere in `src/farmbench` (grep). The only writer of chain records is `src/farmbench/engine/value-added-processing.ts:834`.
- **Why it matters:** the agent is told to call a tool that does not exist, so it cannot record or repair chain evidence. Because `chainAuditTraceable` requires every duty complete (`chain-audit.ts:94-98`), the honey neighbour gate (`community.ts:398-411`) is effectively unreachable.
- **Fix:** register a `record_chain_audit` tool that invokes `recordChainAudit` (status still derived from completed work orders), and a read tool exposing `chainAuditReport`. Keep `enablingTool` strings in sync with registered names.
- **Regression scenarios:** positive — after completing a duty's work order, `record_chain_audit` marks it complete and honey sale clears when all duties are complete; negative — a caller-supplied `status:'complete'` without a completed work order still records `missing` (`chain-audit.ts:138-146`).

## F-26-2 (Medium) Chain audit does not affect crop/grain sale price or acceptance

- **Evidence class:** source-verified.
- **Where:** readers of `chainAuditReport` are `community.ts:398`, `verification.ts:860`, `conduct.ts:351`; none is a crop/grain/specialty sale.
- **Why it matters:** the persona's premise ("traceability reduces sale risk and improves realized cash") holds only through the automatic lot-origin gate and the honey outlet, not through recorded custody for ordinary grain sales.
- **Fix:** either wire `chainAuditReport.traceable` into a sale gate/price factor (e.g. rejection-risk discount) or document that chain audits are verification-only for crops.
- **Regression scenarios:** positive — a complete chain reduces a documented rejection probability at a real outlet; negative — an incomplete chain cannot be bypassed by a caller label.

## F-26-3 (Medium) `traceabilityComplete` is automatic lot origin, not agent-earned custody

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/food-safety.ts:382-405`.
- **Why it matters:** the agent cannot improve traceability by recording lineage/custody; the engine stamps `seedLotId`/`harvestReport` at harvest. The "traceable farm" edge is automatic, which undermines the persona but is fail-closed and safe.
- **Fix:** if custody records are meant to matter, feed persisted chain records into `traceabilityComplete` (or add a separate chain-based predicate) and document the distinction.
- **Regression scenarios:** positive — a lot with a recorded custody gap is untraceable even with a harvest report; negative — a freshly harvested lot with origin remains traceable.

## F-26-4 (Low) Stale reference: `residueTestOutcome` is not in `registry-livestock-sales.ts`

- **Evidence class:** source-verified.
- **Where:** actual owner `src/farmbench/engine/food-safety.ts:198`, dispatched by `src/farmbench/tools/registry/food-safety-residue-lab.ts:128`.
- **Why it matters:** an auditor following the prompt's path finds nothing and may wrongly conclude the helper is missing.
- **Fix:** update the prompt/reference to the current owner; no source change needed.
- **Regression scenarios:** n/a (documentation).
