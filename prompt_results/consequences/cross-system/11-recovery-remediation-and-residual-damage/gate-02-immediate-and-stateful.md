# Gate 02 — Immediate and stateful

Recovery's first effect changes persisted treatment, hold, residue, repair, grade, stand, or head state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Treatment course | record persisted with product and dose | src/farmbench/engine/livestock-health.ts#recordTreatment |
| Hold stamp | withdrawal hold blocks sale gate | src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed |
| Residue record | contamination recorded per field | src/farmbench/engine/sprayer-hygiene.ts#recordContamination |
| Rinsate disposal | rinsate disposed with record | src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate |
| Repair record | condition gain plus cost persisted | src/farmbench/engine/machinery.ts#repairMachine |
| Dried grade | post-dry grade persisted on lot | src/farmbench/engine/drying.ts#effectiveGradeForLot |
| Replant stand | stand replaced under fitness curve | src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion |
| Head removal | head and value written down | src/farmbench/engine/livestock-value.ts#removeHeadAndValue |
| Block removal | block removed with history kept | src/farmbench/engine/perennial-blocks.ts#removeBlock |
| Duty record | waste duty recorded with cost | src/farmbench/engine/waste-system.ts#deadStockCompliance |

Verdict: Pass

Evidence class: source-verified
