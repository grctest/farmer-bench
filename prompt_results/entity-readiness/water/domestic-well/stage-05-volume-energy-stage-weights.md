# Stage 5 — Volume, energy and stage weights

Verifies mm→litres, 1,440-min capacity, tariff and crop-stage weights change state/cash.

| Claim | Evidence | Class |
|---|---|---|
| Volume | `engine/water-rights.ts#irrigationVolumeLitres:492` uses `LITRES_PER_ACRE_MM=4046.8564224` (`:60`) | source-verified |
| Well capacity | `#wellCapacityMm:270-285`: `capacityLpm × 1440 × condition × (1 − 0.25·drought) / (acres × LITRES_PER_ACRE_MM)` | source-verified |
| Energy | `#irrigationEnergyKwh:503`, `#irrigationEnergyCostCents:518`; tariff 12¢ (catalog) with 11/10 source-type fallbacks (`applyIrrigateCompletion:1230-1236`) | source-verified |
| Stage weights | `#IRRIGATION_STAGE_WEIGHTS:537`, `#irrigationStageWeight:557` (corn flowering 1.5, grain fill 1.25; soybean grain fill 1.4; planted/emergence 0.7) | source-verified |
| State effect | `field.soil.waterMm` + `right.usedMl` + cash posted once (`applyIrrigateCompletion:1215-1280`) | source-verified |

**Trace:** completion → volume → capacity/right clamp → stage/uniformity/setback delivery → soil water + energy ledger → NAV.
**Verdict:** PASS.
