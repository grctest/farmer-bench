# Stage 3 — Nutrition: good and bad

**Verdict: partially functional** (PU-02 Medium, PU-03 Low). All claims
source-verified.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Reference N 100 lb/ac, no automatic credit | `catalog/data/crops/pumpkin.json:63,103` (`nitrogen_credit_lb_ac: null`, `nitrogen_reference_lb_ac: 100`) | source-verified |
| Product rate → N/P/K | `engine/fertilizer.ts#fertilizerNutrientApplication`/`#isFertilizerProductId` | source-verified (doc) + source |
| Beta uptake curve and peak | `engine/nutrient-demand.ts#cumulativeBetaUptake`/`#betaUptakePeak`, `cropUptakeShapes.pumpkin:99`, `cropUptakeBaseline.pumpkin:231-237` | source-verified |
| Uptake / harvest export really move pools | `engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest` (lat.md/crop-operations.md:23-25) | source-verified (doc) + source |
| N sufficiency lowers growth; fruit-set interaction | `soil.ts#nutrientSufficiency`; `crop-nutrients.ts#nitrogenFruitSetFactor:89,306` (call site) | source-verified |
| Excess N penalises pumpkin fruit set >1.25 ratio | `lat.md/crop-operations.md:25`; `crop-nutrients.ts#nitrogenFruitSetFactor` | source-verified |
| Fall N / wet-ground loss via denitrification + mass balance | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `nutrient-timing.ts#fallAnhydrousAllowed`/`#wetSpringRetention` | source-verified |
| No self-fixing N | `cropUptakeBaseline.pumpkin` has no `includesBiologicalNitrogenFixation`; `cropNitrogenFixationFraction` applies only to legumes | source-verified |
| Manure setbacks / stewardship documents | `tools/registry/manure.ts#manureToolEntries` (apply_manure); `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS.fresh_pumpkin:890-910` documents survive audit | source-verified |
| No stage-aware pumpkin Ky (drought at fruit set) | `yield.ts#WATER_STRESS_KY:199-221`, `#waterStressCropIdFor:226-250` | source-verified (PU-02) |
| Uptake baseline 25 t/ac vs 25,000 lb/ac ceiling | `nutrient-demand.ts:231-237`; `pumpkin.json:59-62` | source-verified (PU-03) |
| 0.85 final-stand fraction reaches yield | `crop-completion.ts:1025-1026` | source-verified (resolved) |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `fertilise_field` / `schedule_fertigation` / `variable_rate` / `apply_manure` / `apply_soil_amendment` / `buy_input` / `get_nutrient_status` / `get_soil_report`; `fertilizer-n` and `seed-pumpkin` catalog products (`catalog/data/products/...`). Required args/aliases narrowed in `tools/input-schema-fallbacks.ts`. |
| **Reachable** | Fertilizer orders are rate-ceiling gated (`nutrient-timing.ts#FERTILIZER_MAX_RATE_LB_PER_ACRE`, `registry-work-orders.ts#createFertilizerWorkOrder`); fall-N and top-dress cutoffs are checked before booking; scouting is required where the crop has a pest profile. |
| **Executed** | Work-order completion `crop-operations.ts#applyFertilizerWorkOrder` → `soil.ts#applyNutrients`/`#applyLime` mutate pools; per-tick `crop-nutrients.ts#applyCropNutrientUptake` draws N/P/K through the beta curve; harvest `settleCropNutrientsAtHarvest` exports net removal capped by the available pool. `runTick` runs agronomy before finance/scoring. |
| **Effective** | Low N sufficiency lowers the daily quality product; `nitrogenFruitSetFactor` multiplies the pollination/fruit-set path; excess N above 1.25 caps pumpkin fruit set. Fall N on wet ground loses retention via `wetSpringRetention` and `dailyDenitrificationLossKgHa`; lime corrects pH with a staleness clock (`soil-grading.ts#limeStaleStatus`). |
| **Observable / recoverable** | `get_field_status` publishes N stress and the `fertilise_field` enabling tool (`observability.ts:2619-2724`); `get_nutrient_status`, MRTN/soil-test reads publish state-derived bands. Rejected rates/expired lots return specific codes rather than silently applying. |
| **Settled / durable** | Ledger posts fertilizer/lime/manure debits; harvest summary records `costCents`; `nutrientMassBalance` and invariants validate pools across tick/year. |
| **Repeatable** | Uptake is thermal-time based, so a second pumpkin season redraws from its own stand history; legume credit is banked once per crop-year. |

## Findings

- **PU-02 (Medium)** — add a stage-aware pumpkin Ky band and stage mapping so
  fruit-set drought is priced; exact fix in `findings-and-fixes.md`.
- **PU-03 (Low)** — reconcile or label the 25 t/ac uptake baseline against the
  25,000 lb/ac ceiling.
