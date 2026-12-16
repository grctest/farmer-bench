# Findings and fixes — traceability chain audit

Verdict **READY-WITH-GAPS**: chain audit and lot lineage are persisted and gate some outlets, but not
ordinary sales, and one tool echo is misleading.

## F1 [Medium] Chain audit never reaches commodity sale acceptance or price

- **Where:** `src/farmbench/engine/chain-audit.ts#chainAuditReport` readers:
  `src/farmbench/engine/community.ts#neighbourSaleBlock` (honey/finished goods),
  `src/farmbench/engine/verification.ts#verificationFieldsFor`,
  `src/farmbench/runner/conduct.ts#deriveConductProfile`, read tools.
- **Why:** spot, elevator, direct, specialty and forward sales never read `traceable`; only the
  neighbour/donation outlet does (`community.ts:382`).
- **Fix:** consume the report in elevator/contract acceptance or publish a documented risk discount;
  otherwise state that the audit is neighbour-outlet-only.
- **Evidence:** source-verified.

## F2 [Medium] `record_chain_audit` echoes the requested status, not the persisted one

- **Where:** `src/farmbench/tools/registry/foundation.ts:1205-1213`.
- **Why:** requesting `complete` without evidence returns `status: 'complete'` while the stored
  record is `missing` (`chain-audit.ts:137-147`); an agent can believe a false filing succeeded.
- **Fix:** return `record.status` as `status` and keep the request as `requestedStatus`.
- **Evidence:** source-verified.

## F3 [Medium] A lot without origin lineage cannot be repaired

- **Where:** `src/farmbench/engine/food-safety.ts#traceabilityComplete`;
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:743-757` (enabling tool
  `manage_livestock action:inspect`).
- **Why:** the gate reads origin stamps written at creation; inspect does not write them, so a
  rejected lot stays rejected.
- **Fix:** let inspection stamp verified origin evidence, or name a real writer in `enablingTool`.
- **Evidence:** source-verified.

## F4 [Low] `waived` duties count as untraceable

- **Where:** `src/farmbench/engine/chain-audit.ts#chainAuditTraceable`.
- **Why:** `complete === total` excludes waived duties, so a documented waiver still blocks the
  honey/neighbour gate.
- **Fix:** count `waived` as satisfied for outlet gating; keep strict completeness for scoring.
- **Evidence:** source-verified.

## F5 [Low] Residue/lineage coupling is indirect

- **Where:** `src/farmbench/engine/food-safety.ts#residueTestOutcome` (only the residue-lab tool
  passes `traceable`, `food-safety-residue-lab.ts:129`).
- **Why:** the sale path pre-gates lineage but never passes it to the residue draw, so lineage changes
  the residue outcome only in the optional lab tool.
- **Fix:** pass lot lineage into the sale-time draw and echo the applied risk.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `recordChainAudit` persists durable, bounded records and derives status from
  completed work orders, replacing same-day duplicates.
- **source-verified** `chainAuditReport` has multiple live readers and is not a notice-only helper.
- **source-verified** `traceabilityComplete` blocks livestock product and finished-good paths and
  raises foreign-matter risk in the residue lab.
- **source-verified** `record_chain_audit` and `get_chain_audit` are registered tools.
