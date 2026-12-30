# Stage 3 — Nutrition: good and bad

## Scope

Reference N 80 lb/ac; N → protein via `barleyProteinPctFromNitrogen`; split N vs
a single heavy early dose; `fertilizerNutrientApplication`,
`cumulativeBetaUptake`/`betaUptakePeak`, `applyCropNutrientUptake`,
`settleCropNutrientsAtHarvest`, `nitrogenStressFactor`,
`dailyDenitrificationLossKgHa`, `nutrientMassBalance`; stale lime and fall N on
wet ground.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `fertilise_field`, `get_malting_n_guidance`, `soil_test`, `get_field_status` (`projectedGrainProteinPct` + `projectedGrainProteinHint`). |
| Reachable | pass | `fertilise_field` accepts product, rate, `growthStageAtApplication`; `get_malting_n_guidance` is phase `*` and read-only. |
| Executed | pass | `applyFertilizerWorkOrder` (`crop-operations.ts`) applies `fertilizerNutrientApplication`, acidification, retention; `get_malting_n_guidance` computes the band from `barleyProteinPctFromNitrogen`. |
| Effective | **partial** | N moves soil pools and protein when a barley stand exists, but **pre-plant N is not captured in `field.proteinInputs`** (F-04): the guard `field.cropStand?.cropId === 'barley'` is false before planting. A pre-plant-only N program therefore settles `feed` (factor 0.7) regardless of protein. |
| Observable | pass | `get_field_status` publishes `projectedGrainProteinPct` (persisted protein wins; fallback from soil N via the response surface) and the malting band hint with `get_malting_n_guidance` / `fertilise_field` enabling tools. |
| Settled / durable | pass | Soil N persists; harvest export via `settleCropNutrientsAtHarvest` capped by soil pool; ledger debits fertilizer inventory. |
| Repeatable / economical | not probed | No fixed-seed run; response surface provisional (`nutrientCalibrationHooks`). |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `fertilise_field` (field-work.ts), `get_malting_n_guidance` (observability.ts), `get_field_status` |
| Schema | `fertilise_field`: productId, rateLbPerAcre, growthStageAtApplication (`pre_plant`/`side_dress`/`top_dress`), acres; guidance: `crop`, `targetProteinPct` |
| Registration | `tools/registry/field-work.ts#fieldWorkToolEntries`; `observability.ts#getMaltingNGuidance` |
| Availability | field exists, budget/stock; guidance phase `*` |
| Handler | `crop-operations.ts#applyFertilizerWorkOrder` → `fertilizerNutrientApplication` → `applyNutrients(field.soil, ...)`; `phosphorusStratification` for P |
| Engine mutation | soil N/P/K, pH acidification (`acidificationPhDelta`, floor 4.5), `field.proteinInputs` |
| Scheduler / Night | `agronomy.ts` per-tick `applyCropNutrientUptake`; Night `dailyDenitrificationLossKgHa` / `nutrientMassBalance` |
| Persisted state | `field.soil`, `field.proteinInputs` (`nitrogenRateLbAc`, `nitrogenTiming`, `soilNSupplyLbAc`, `proteinPct`, `passes`) |
| Observation / alerts | `projectedGrainProteinPct`, `projectedGrainProteinHint`; `get_malting_n_guidance` band/timing readout |
| Ledger / NAV | fertilizer inventory consumed (`consumed.valueCents` posted via `postLedgerEntry`); soil nutrients on farm value |
| Evidence | `source-verified` |

## Checks and outcomes

- `barleyProteinPctFromNitrogen`: `9.5 + (effectiveN − 60) × 0.022`, clamped
  7–16%, with top-dress 1.6× and side-dress 1.2× weighting. At the 80 lb/ac
  reference with 20 lb/ac default soil supply → ~10.4% (in band 9–12.5%);
  over-application above ~176 lb/ac (with no timing uplift) pushes above 12.5%.
- `get_malting_n_guidance` scans rates and publishes the in-band rate window and
  timing uplifts (read-only; no application).
- P/K uptake uses a Liebig minimum with provisional P/K response; burn factors
  from `N_BURN_RATIO_TRIGGER` and P/K thresholds in `spatial-nutrients-spray-health.ts`.
- Stale lime (`soil-grading.ts#limeStaleStatus`, `limeStalenessYieldFactor`
  −3%) and wet-ground denitrification (`dailyDenitrificationLossKgHa`) are live.
- Good practice: pre-plant + side-dress split to stay inside 9–12.5%. Bad
  practice: one heavy early dose above ~176 lb/ac (protein >12.5% → feed),
  assuming a stubble crop needs no N (yield penalty via `nitrogenStressFactor`).

## Findings

- F-04 (High): pre-plant N is never recorded in `field.proteinInputs`.
- F-01 (High): the protein-derived malting grade is then discarded by the
  field-moisture gate at harvest (stage 9).
