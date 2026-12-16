# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- Recovery's first effect is persisted: treatment records on `HerdState.treatments` (`src/farmbench/engine/livestock-health.ts#recordTreatment`), drying batch and moisture copy (`src/farmbench/engine/drying.ts#dryGrainLot`), repair condition/resale (`src/farmbench/engine/machinery.ts#withRecomputedResale`), contamination debits (`src/farmbench/engine/sprayer-hygiene.ts#recordContamination`), graded-lot disposal (`src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot`), head/block removal (`src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `src/farmbench/engine/perennial-blocks.ts#removeBlock`).
- Readers consume those fields: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.
