# Nutrient-sufficiency uptake farmer — agentic readiness audit (v2, original analysis)

**Verdict: Partially ready.** Core gap: the physiology chain itself is wired end-to-end (product → pool → beta uptake → sufficiency × pH → crop quality → yield), but the *live computed sufficiency/limiting nutrient is not observable* — `get_nutrient_status` returns static pool-threshold strings — and seed 1 is unprofitable with no physiology counterfactual.

- **Lens:** stage-shaped uptake and sufficiency convert soil N/P/K and pH into yield (the physiological effect of nutrients, not MRTN rate math).
- **Method:** read current source; no live model provider.
- **Design intent read:** `lat.md/crops.md#Nutrients and fertilizer`, `lat.md/nutrient-herd-detail.md#Uptake shapes`/`#Recommendations`, `lat.md/precision-agronomy.md#Variable rate`, `lat.md/enterprise-economics.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, shared docs.

## Stage index
| Stage | File | Status |
|---|---|---|
| 1 Pool and pH orientation | [stage-1-pool-and-ph-orientation.md](stage-1-pool-and-ph-orientation.md) | Partial (pools/pH seen, live sufficiency not) |
| 2 Product-to-nutrient conversion | [stage-2-product-to-nutrient-conversion.md](stage-2-product-to-nutrient-conversion.md) | Works |
| 3 Beta-shaped uptake over thermal time | [stage-3-beta-shaped-uptake-over-thermal-time.md](stage-3-beta-shaped-uptake-over-thermal-time.md) | Works |
| 4 Sufficiency and pH limits on growth | [stage-4-sufficiency-and-ph-limits-on-growth.md](stage-4-sufficiency-and-ph-limits-on-growth.md) | Works (but unobservable) |
| 5 Harvest export and profit | [stage-5-harvest-export-and-profit.md](stage-5-harvest-export-and-profit.md) | Partial (seed 1 loss, no counterfactual) |

## What works now
- `fertilizerNutrientApplication` converts product rates (N, P2O5, K2O) to real kg/ha nutrient units with efficiency factors, and is called by the live fertilize work-order settlement (`src/farmbench/engine/fertilizer.ts:32-66`; `src/farmbench/engine/crop-operations.ts:215-230`).
- `applyCropNutrientUptake` applies beta-shaped, GDD-distributed demand from `cropUptakeShapes` → `nutrientDemandForGddInterval` → `cumulativeBetaUptake`, debits real soil pools and returns Liebig sufficiency (`src/farmbench/engine/crop-nutrients.ts:165-287`; `src/farmbench/engine/nutrient-demand.ts:331-541`). It runs every tick in the live agronomy system (`src/farmbench/engine/agronomy.ts:695-706`).
- `nutrientQuality = min(sufficiency N,P,K) × burn factors × fruit-set`, multiplied by `phQualityFactor(soil.ph)`, feeds the crop-quality accumulator (`crop-nutrients.ts:268-286`; `agronomy.ts:1201-1203`); pH gate is reachable (opening loam pH 5.8 → factor 0.94, `soil.ts:179-184,638-645`).
- Harvest export is capped by available soil pools (`src/farmbench/engine/crop-nutrients.ts:290`; CHANGELOG).

## What is broken / missing
- `get_nutrient_status` returns hard-coded `sufficiency.nitrogen = 'see get_corn_mrtn_n_rate_band…'`, `phosphorus ≥12 → 'excessive'`, `potassium ≥90 → 'adequate'` (`src/farmbench/tools/registry/observability.ts:1201-1210`). The live sufficiency, limiting nutrient and uptake totals are neither persisted nor projected into `buildObservation`/`FieldObservation`.
- Seed 1 is unprofitable (−470,673¢); no nutrient-physiology counterfactual lens (the `soil_fertility` lens only varies N/P/K pools).

Full ranking and fixes: [findings-and-fixes.md](findings-and-fixes.md).
