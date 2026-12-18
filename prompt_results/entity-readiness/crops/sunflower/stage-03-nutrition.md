# Stage 3 — Nutrition: good and bad (`sunflower`)

Verdict: **partially functional** (SF-02, Low). Persona seed 42 / realism_v1 / standard
opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| 50 lb/ac N reference published and not replaced by a generic default | `sunflower.json:108` `nitrogen_reference_lb_ac: 50`; `get_crop_guide` `nitrogenReferenceLbAc` (`observability.ts:1806`); `registry-work-orders.ts:1687` | source-verified |
| N/P/K applications from product rates | `fertilizer.ts#fertilizerNutrientApplication:50` | source-verified |
| Beta uptake curve and peak per crop | `nutrient-demand.ts#cumulativeBetaUptake:613`, `#betaUptakePeak:679`; sunflower shape `:94-98` | source-verified |
| In-season uptake draws / settlement export move soil N/P/K | `crop-nutrients.ts#applyCropNutrientUptake:189`, `#settleCropNutrientsAtHarvest:328` (called `crop-completion-harvest.ts:830`, `crop-zone-commit.ts:633`, `crop-completion.ts:1572`) | source-verified |
| Nitrogen stress responds to sufficiency | `yield.ts#nitrogenStressFactor:104`; live ET/nitrogen quality in agronomy → dailyQualityProduct | source-verified |
| Harvest seed export on lb basis (0.03 lb N/lb seed), not bushel | `nutrient-demand.ts#NUTRIENT_REMOVALS.sunflower:344-349`, `#cropNutrientRemovalKgHa:478` | source-verified |
| Oilseed 28–32 lb/bu (30 midpoint) used for capacity/shrink, not nutrient export | `crop-quality.ts#oilseedLbPerBushel:2609` | source-verified |
| Fall N wet-ground loss / mass balance; late top-dress misses uptake window | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `crop-nutrients.ts#amendmentNitrogenCreditPerTick`; `lat.md/crops.md#Nutrients and fertilizer` | source-verified |
| **Open:** uptake baseline targets 2,500 lb/ac vs 2,200 ceiling | `nutrient-demand.ts#UPTAKE_BASELINES.sunflower:211-217` | source-verified |

## Complete trace

- **Public tool / action + schema:** `fertilise_field` / `schedule_fertigation` (rates, product
  id, acres, zone scope), `get_crop_guide` (N reference 50), `get_soil_status`/`get_field_status`
  (soil N/P/K/pH sufficiency), `recommend_lime`, `get_nutrient_status`. Caller rate for a
  small-grain crop is repriced to the catalog reference; sunflower is not in
  `SMALL_GRAIN_N_CROPS` (`nutrient-recommendations.ts:81-86`), so its 50 lb/ac is published as
  guidance rather than silently replaced by a generic oilseed/row-crop default.
- **Registration / availability:** fertilizer work orders registered in `TOOL_REGISTRY` via
  field-work/registry-work-orders; require product id, acres, cash/inventory and phase windows.
- **Handler / engine mutation:** `applyFertilizerWorkOrder` → `fertilizerNutrientApplication`
  → `soil.ts#applyNutrients`; lime via `applyLimeWorkOrder`/`applyLime`; uptake each tick via
  `applyCropNutrientUptake` (Liebig min of N/P/K sufficiency, burn factors, fruit-set); harvest
  export via `settleCropNutrientsAtHarvest` capped by available soil pool, residues return to
  organic pools.
- **Scheduler / Night caller:** agronomy tick advances uptake on thermal time
  (`cumulativeBetaUptake` over stand GDD); Night denitrification/mineralization moves N pools.
- **Persisted state / invariants:** soil N/P/K pools, amendment records, uptake per stand;
  `assertStateInvariants` checks non-negative pools and application accounting.
- **Observation / alert:** `get_field_status` nitrogen/water stress, N sufficiency, stale-lime
  status (`soil-grading.ts#limeStaleStatus`) with enabling tool; `waterStressKyDiagnostics` live.
- **Ledger / NAV:** fertilizer/lime/crop-protection debits post once per order id; harvest
  export changes soil assets but no direct cash (it lowers future input need).
- **Exact source symbols:** as in matrix.

## Notes

- Bad practice is priced: over-application triggers N-burn factors
  (`spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER`); fall N on wet ground loses via
  denitrification/leaching; stale lime drags `soilGradingQualityFactor` and
  `limeStalenessYieldFactor`; a top-dress outside the sunflower uptake peak draws little N.
- The 2,500 lb/ac uptake target (SF-02) is a source-verified estimate inconsistency, not a
  wrong-unit conversion: nutrient removal uses `yieldUnit: 'lb'` directly.
- Runtime not probed.
