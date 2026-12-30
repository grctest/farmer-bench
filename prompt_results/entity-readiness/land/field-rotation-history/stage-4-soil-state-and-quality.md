# Stage 4 — Soil state and quality

**Verdict: Functional at source level (runtime not re-probed).** Soil state, texture/field-capacity baseline, pH/nutrient sufficiency, lime application, the mass-balance seam and the soil-quality NAV bucket are live.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Soil constants and constructor | `soil.ts#SOIL_TEXTURES:27`, `#SOIL_NITROGEN_BASELINES:103`, `#createSoil:191` | source-verified |
| Texture water table | `soil.ts#fieldCapacityMmForTexture:265`, `#wiltingPointMmForTexture:270` | source-verified |
| pH and nutrient sufficiency reach quality | `soil.ts#phQualityFactor:754`, `#nutrientSufficiency:818`; `agronomy.ts:2052` (`nutrientQuality * phQualityFactor`) | source-verified |
| Lime application live | `soil.ts#applyLime:733`; `crop-operations.ts#applyLimeWorkOrder:687`; `spatial-nutrients-spray-health.ts#applyLimeToZones:1134`; `apply_lime` (field_work, M/A/E) | source-verified |
| Mass-balance residual seam | `soil.ts#nutrientMassBalance:1015`, used in `updateSoilWithFlux` (`soil.ts:1138`) | source-verified |
| Soil quality NAV constant and clamp | `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE:433` = 8,000; `environmentalQualityBreakdown:596-656`, factor clamp 0.5..1.1 (`638-650`) | source-verified |
| Compaction / deep compaction / stone write-downs | `scoring.ts:632-644` (`compaction`, `deepCompaction`, `stoneLoad` multipliers) | source-verified |
| NAV bucket is consumed | `scoring.ts:928` (`sums.quality`), `:1023-1040` (book haircut on positive quality, write-downs preserved), `computeNav` | source-verified |
| Soil state reaches biological yield | `yield.ts#biologicalYield`, `agronomy.ts` `physicalQuality`/`nutrientQuality` through `advanceFieldCrop` | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public write | `apply_lime`; `start_work_order` till/fertilize completion updates soil |
| Public read | `get_field_status` (soil fields via `fieldDecisionProjection`), `get_nutrient_status`, `recommend_lime` |
| Engine | `createSoil`, `updateSoilWithFlux`, `applyLime`, `phQualityFactor`, `nutrientSufficiency`, `nutrientMassBalance` |
| Persisted state | `field.soil`, `field.soilClass`, `field.lime`, `field.compaction`, `field.stoneLoad` |
| Scheduler/Night | agronomy tick (`updateSoilWithFlux`) per tick; lime work-order completion |
| Invariants | soil nutrient `nitrogen = nitrate + ammonium` seam used by `applyNutrients`; `assertStateInvariants` soil checks |
| Ledger/NAV | `environmentalQualityBreakdown.soilQualityCents` → `computeNav` / `computeDetailedNav` |
| Observation | `get_field_status` publishes soil class, pH, nutrient pools via status; soil quality is book-only NAV |

## Notes

- `SOIL_QUALITY_CENTS_PER_ACRE` = 8,000 with the 0.5–1.1 clamp and compaction/deep/stone write-downs is a live NAV adjustment per field acre (book-only bucket; no sale outlet).
- No finding specific to this stage apart from the shared `FH-05` visibility gap.
