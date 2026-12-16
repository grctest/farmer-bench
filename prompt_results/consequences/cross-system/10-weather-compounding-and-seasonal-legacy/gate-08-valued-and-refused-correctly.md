# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- Damaged grade reaches pricing: `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, `#rootFrostExposureLossPct`, `#applyRootFrostExposure`, `#harvestGradeForCrop`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`.
- Sale gate parity: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- Frost gate parity: `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` calls `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity` (verified in source).
- Insurance: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `#cropPolicyActiveFor`.
- Caller weather/grade overrides are dropped (`src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`).
