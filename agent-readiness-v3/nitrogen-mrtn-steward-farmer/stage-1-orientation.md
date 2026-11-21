# Stage 1 — Orientation

The agent must first see soil nutrient pools, pH, and credit-relevant history before spending on nitrogen.

## Intended behavior

`get_field_status` and the soil-test readers are the agent's ground truth for fertility. `lat.md/crops.md#Soil` says one soil model tracks water, temperature, nutrients, pH and compaction per field, and `lat.md/precision-agronomy.md#Soil testing` frames soil tests as the priced path to real nitrate credits. `lat.md/tools#Observations` promises compact views that expose farm truth without leaking operator-only state.

## What works now

- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`, probe OK) returns field acres, `trafficable`, `soilWaterMm`, `soilTempC`, `gddAccrued`, crop id/stage, `cropQuality`, the last four `fieldHistory` crops, `zoneCount`, prescriptions and sensor scope. Credit-relevant *rotation history* is visible: probe returned `fieldHistory: []` on the seeded field, and after a corn season it carried `{cropId:'corn', yieldPerAcre:…}`.
- `get_soil_status` / `get_soil_report` (`src/farmbench/tools/registry/observability.ts#getSoilStatus`, `src/farmbench/tools/registry/observe.ts:758`, both probe OK) return soil class B with `soilClassYieldMultiplier: 0.85`, lime status/staleness, and a `coarseEstimate` texture prior. The prior carries `analytes: {ph: 6.5, phosphorusPpm: 9, potassiumPpm: 64, organicMatterPct: 3}` — pH, P, K and OM are visible before any lab result.
- Completed tests expose `nitrateCredit`, `invalidatedAnalytes`, sampling conditions, turnaround and the IDW raster for `precision_grid` mode (`src/farmbench/engine/soil-test.ts#soilTestNitrateCredit`, `src/farmbench/tools/registry/observe.ts:831-930`).
- `get_fertilizer_applications` and `get_manure_applications` (`src/farmbench/tools/registry/observe.ts:525,999`) read the application ledgers; both returned `[]` on the fresh field and a full record after settlement.

## What is broken or missing now

- **No current soil N pool and no pH in `get_field_status`** (NM-4, Medium). Its row shape (`src/farmbench/tools/registry/observability.ts:158-192`) has no `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph` or `organicMatterPct`. The agent must call a second tool to get pH, and cannot see plant-available N at all: `coarseEstimate.notEstimated` explicitly lists `nitrateNitrogenPpm` and `ammoniumNitrogenPpm`, and its `limitation` says dynamic nitrate/ammonium are not estimated. The only way to see N is to pay for `soil_test` and wait its 1–3 business days. This is defensible as a paid-information design (`lat.md/precision-agronomy.md#Soil testing`), but it means a nitrogen-steward cannot verify pool overdraft or sufficiency from free observations.
- **No fertility-specific observation.** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`, line 643) publishes generic alerts/deadlines/opportunities; there is no `nutrient` view, no N-sufficiency read-out, and no opportunity naming `fertilise_field` or `get_corn_mrtn_n_rate_band` (NM-6).

## Exact fixes

1. Add a bounded `soilNutrients` block (`nitrogenKgHa`, `nitrateNitrogenKgHa`, `ammoniumNitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`, `organicMatterPct`) to the `get_field_status` row in `src/farmbench/tools/registry/observability.ts:158-192`, gated behind the existing observability level so fidelity levels stay honest. Cite `[[crops#Crops and soil#Soil]]`.
2. Add a `nitrogen` opportunity entry to `visibleProfitOpportunities` / `buildObservation` that names `get_corn_mrtn_n_rate_band` and `fertilise_field` with `requires: ['field_id','product_id','rate_lb_ac']`, so a text-only agent finds the fertility lever (NM-6).
