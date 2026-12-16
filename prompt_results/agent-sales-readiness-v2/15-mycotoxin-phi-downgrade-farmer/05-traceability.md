# Stage 5 — Traceability

**Question:** check `traceabilityComplete`; does an incomplete chain change
acceptance, or only emit a notice?

## What the source shows

- `src/farmbench/engine/food-safety.ts#traceabilityComplete(lot)` checks lot lineage fields; `#traceabilityLotId` returns `UNTRACEABLE` when it fails.
- Hard gates:
  - `tools/livestock/registry-livestock-sales.ts` refuses any sale of a residue-tested product whose lots are untraceable with `TRACEABILITY_INCOMPLETE` and enabling `manage_livestock action:inspect`.
  - `food-safety.ts#lotConsumptionBlock` refuses with `TRACEABILITY_INCOMPLETE` (enabling `record_chain_audit`) unless `requireTraceability` is false.
  - `value-added-processing.ts` refuses processing a batch whose source lot is untraceable.
- `traceabilityComplete` also feeds the residue draw (`traceable` input) so an untraceable lot cannot claim a clean lineage-based draw.

## Verdict

**Works.** Traceability is a settlement gate, not just a notice. No gap.

## Evidence

Source-verified: `engine/food-safety.ts#traceabilityComplete`,
`#lotConsumptionBlock`; `tools/livestock/registry-livestock-sales.ts`;
`engine/value-added-processing.ts`.
