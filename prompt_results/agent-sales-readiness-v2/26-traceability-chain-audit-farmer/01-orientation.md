# Stage 1 — Orientation

Question: does `buildObservation` expose lot lineage, custody gaps and audit status before sale?

## What works

- **source-verified** `get_chain_audit` returns the full `chainAuditReport`: per-duty rows with
  `status: complete | missing | waived`, evidence tool, summary counts and `traceable`
  (`src/farmbench/tools/registry/foundation.ts:1136-1138`).
- **source-verified** `get_lifecycle_guide` in `src/farmbench/tools/registry/w3-read-tools.ts:621`
  merges the audit rows per chain/duty so an agent can see which duty is missing and which tool
  evidences it.
- **source-verified** Per-lot lineage is surfaced in inventory/sale read paths:
  `traceable: traceabilityComplete(lot)` appears in the observation views
  (`src/farmbench/engine/observe-views.ts:1349`), the residue-lab read
  (`food-safety-residue-lab.ts:135`), quotes (`quotes.ts:641`) and w3 read tools
  (`w3-read-tools.ts:456`).

## What is missing for an agent

- **source-verified** There is no single observation field that says "this saleable lot's lineage is
  incomplete because <field> is missing"; `traceabilityComplete` returns a bare boolean from an
  origin-field OR-chain (`src/farmbench/engine/food-safety.ts:379-402`). The agent must infer which
  origin field is absent.
- **source-verified** Chain-audit traceability (global duty completeness) and lot lineage
  (`traceabilityComplete`) are two different notions with the same word; neither readout explains
  the other.

Fix: add a per-lot lineage breakdown (`seedLot`, `harvestReport`, `origin`, `processedFromLotId`)
with the missing fields named, and label chain-audit traceability separately.
