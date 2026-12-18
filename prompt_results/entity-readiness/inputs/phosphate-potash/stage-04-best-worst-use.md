# Stage 4 — Best and worst use (`fertilizer-p2o5` / `fertilizer-k2o`)

Persona: seed `1`, `realism_v1`, canonical `standard` opening, 365-day horizon.
**Verdict: partially functional.** Correct-rate/timing improves P/K sufficiency
and over-application/expiry/out-of-window paths are observable, but the worn
spreader's metered shortfall never reaches soil (PK-13) and the runoff readout
disagrees with settlement on unmanaged fields (PK-1). All claims are
**source-verified**.

## Evidence matrix

| Gate | Status | Evidence (current symbol) | Class |
|---|---|---|---|
| Exposed (E) | pass | Same `fertilise_field`, `variable_rate_apply`, `apply_lime` entries as stage 3; P/K burn and runoff advisories are exposed through `get_nutrient_status` and `get_field_status`. | source-verified |
| Reachable (R) | pass | Correct use: rate ≤ `#fertilizerMaxRateLbPerAcre` (300 lb/ac), live crop/prescription, inventory on hand. Bad use is reachable: an over-rate call reaches `RATE_ABOVE_MAX`, stale stock reaches `EXPIRED_PRODUCT`, late top-dress reaches `TOP_DRESS_CUTOFF`. | source-verified |
| Executed (X) | pass | `applyCropNutrientUptake` runs per crop tick with beta-shaped demand (`crop-nutrients.ts:189-319`); burn factors applied at 284-295; runoff debit at `agronomy-field-weather.ts:350-373`. | source-verified |
| Effective (F) | partial | P/K sufficiency uses Liebig `min` of N/P/K (`crop-nutrients.ts:297-302`), so one abundant nutrient cannot mask another. P/K burn: `src/farmbench/engine/spatial-nutrients-spray-health.ts#burnFactorsForSoil` (250-296) with `PK_BURN_RATIO_TRIGGER = 25` (line 81), `PK_BURN_MIN_SOIL_KGHA = 1500` (91), floor 0.7 (83), slope 0.05 (85). Over-application above 12/90 kg/ha loses P/K via `#phosphorusPotassiumRunoffKgHa` (soil.ts:1435-1471). Spreader shortfall is cosmetic (PK-13). | source-verified |
| Observable (O) | partial | `worn_spreader` warning and `actualRateLbPerAcre` reported (`registry-work-orders.ts:1921-1924`, `nutrient-timing.ts:390-393`); runoff advisory `runoffPKgHa`/`runoffKKgHa` in `observe-views.ts:3585-3605` and `get_field_status`; expiry/out-of-window rejections carry reasons. Readout applies runoff to unmanaged fields while settlement does not (PK-1). | source-verified |
| Settled/durable (S) | partial | Over-rate/expired/out-of-window rejections return unchanged state; runoff debits soil in the same tick via `applyNutrientFlux`; spill cleanup posts `professional_fees`/`cash` once (`registry-work-orders.ts:1851-1871`, `nutrient-timing.ts:634-650`). Zoned expense posting missing (PK-11). | source-verified |
| Repeatable (P) | pass | Burn/runoff are pure functions of persisted pool, weather and stage; a second season replays from persisted pools with no extra ledger side effects. | source-verified |

## Good vs bad outcomes (source-derived)

| Case | Intended variable | Current source behavior | Evidence class |
|---|---|---|---|
| Correct rate, in-window P/K application | P/K sufficiency → nutrientQuality | `#fertilizerNutrientApplication` → `#applyNutrients` raises soil P/K; `#applyCropNutrientUptake` draws GDD-distributed demand bounded by the pool and multiplies Liebig `min` sufficiency; `agronomy.ts:2017-2019` folds it into daily quality. | source-verified |
| Over-application above runoff band | soil P/K pool, environmental loss | `#phosphorusPotassiumRunoffKgHa` caps loss at 8% of the pool and prices `(pool − threshold) × 0.02 × transport` for P 12 / K 90 kg/ha; debit applied on managed fields (`agronomy-field-weather.ts:355-373`). | source-verified |
| Extreme P/K accumulation | quality burn | `PK_BURN_RATIO_TRIGGER` 25 and soil > 1,500 kg/ha reduce `phosphorusBurn`/`potassiumBurn` toward floor 0.7, multiplied into `nutrientQuality` (`crop-nutrients.ts:292-305`). | source-verified |
| Stale / expired stock | no application | `#isFertilizerProductExpired` (`nutrient-timing.ts:404-439`) reads `productExpiryDay` from input lots (`fertilizerLotExpiryDay` 423-439); `EXPIRED_PRODUCT` returned before any mutation (`registry-work-orders.ts:1551-1565`). Caller `expiredOverride` is ignored and echoed. | source-verified |
| Top-dress after stage cut-off | no late bonus | `#isTopDressPastCutoff` (`nutrient-timing.ts:279`) gates whole-field and per-zone orders; `TOP_DRESS_CUTOFF` with stage/crop/zone detail (`registry-work-orders.ts:1517-1536, 1735-1761`). | source-verified |
| Worn / uncalibrated spreader | under-delivered P/K | **Missing:** `actualRateLbPerAcre` is reported only; effect uses the planned rate (PK-13). | source-verified |
| Unmanaged (bare) fertilized field | P/K runoff debit | **Missing:** no runoff debit (managed gate); readout still shows a runoff number (PK-1). | source-verified |

## Complete trace

| Link | Current reality |
|---|---|
| Public tool/action + exact schema | As stage 3; `get_nutrient_status` (32 declared keys) and `get_field_status` (34) provide the quality/sufficiency and P/K gauge reads. |
| Registration / availability predicate | `fieldWorkToolEntries` order 16; `observabilityToolEntries` registers `get_nutrient_status` at 1.93 phase `'*'`, `get_field_status` at 1.5 phase `'*'`. |
| Handler | `createFertilizerWorkOrder` gates (rate/expiry/spreader/spill/timing) then books; `applyFertilizerWorkOrder` settles. |
| Engine mutation | Soil P/K pools (`applyNutrientFlux`), crop stand daily quality, soil pH for N only (P/K do not acidify), ledger spill cleanup. |
| Scheduler/Night caller | `runScheduler` work-order completion; agronomy nightly pass calls `applyCropNutrientUptake` (`agronomy.ts:1431-1442`) and runoff debit (`agronomy-field-weather.ts:350-373`). |
| Persisted state and invariants | `field.soil`, `field.zoneSoils`, stand `soilNutrientUptakeKgHa`, `extendedSystems.waste.spills`; `assertSoilState` bounds pools; `state/invariants-waste.ts` validates spill records. |
| Observation / alert | `worn_spreader` warning, `corn_underfed:*` warning (corn/N only), `MIXED_FIELD` notice, `runoffPKgHa`/`runoffKKgHa`, sufficiency bands via `nutrientSufficiencyBand`. |
| Ledger/NAV settlement | Spill cleanup posts once; fertilizer expense whole-field (zoned gap PK-11); soil quality is a signed NAV bucket. |
| Exact source symbols | `engine/nutrient-timing.ts#spreaderUniformityOutcome`, `#isFertilizerProductExpired`, `#isTopDressPastCutoff`, `#mixingPadSpillOutcome`; `engine/spatial-nutrients-spray-health.ts#burnFactorsForSoil`, `#PK_BURN_RATIO_TRIGGER`, `#PK_BURN_MIN_SOIL_KGHA`; `engine/soil.ts#phosphorusPotassiumRunoffKgHa`. |
| Evidence class | source-verified |

## Findings

- **PK-13 (Medium)**, **PK-1 (Medium)** — see
  [findings-and-fixes.md](findings-and-fixes.md). The burn, runoff threshold and
  Liebig mechanics themselves are live and correctly sourced.
