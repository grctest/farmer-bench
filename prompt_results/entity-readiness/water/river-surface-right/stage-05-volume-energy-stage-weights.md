# Stage 5 — Volume, energy and stage weights

Verifies mm→litres, capacity, surface tariff and stage weights change state/cash.

| Claim | Evidence | Class |
|---|---|---|
| Volume | `engine/water-rights.ts#irrigationVolumeLitres:492` with `LITRES_PER_ACRE_MM=4046.8564224` (`:60`) | source-verified |
| Capacity | `#wellCapacityMm:270-285` = `capacityLpm × 1440 × condition × (1 − 0.25·severity)`; purchase capacity = reliable 315 LPM (`water.ts:307`) | source-verified |
| Energy | `#irrigationEnergyKwh:503`, `#irrigationEnergyCostCents:518`; surface tariff 11¢ stamped at purchase (`water.ts:336`), fallbacks 11/10/12 (`water-rights.ts:1230-1236`) — RS-03 | source-verified |
| Stage weights | `#IRRIGATION_STAGE_WEIGHTS:537`, `#irrigationStageWeight:557` | source-verified |
| State effect | soil water + `usedMl` + cash posted once (`applyIrrigateCompletion:1215-1280`) | source-verified |

**Trace:** completion → clamp to right/capacity → stage/uniformity/setback → soil water + energy ledger → NAV.
**Verdict:** PASS with RS-03.
