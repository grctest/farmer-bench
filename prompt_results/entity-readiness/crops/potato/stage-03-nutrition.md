# Stage 3 — Nutrition: good and bad

Beta-shaped N/P/K uptake and harvest export are live for potato, but the published 200 lb/ac reference is a cost/pricing input only and `nitrogenStressFactor` has no engine caller; excess-N maturity/hollow-heart is not modeled.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `fertilizerNutrientApplication` converts rates to N/P/K | source-verified | PASS | `engine/fertilizer.ts#fertilizerNutrientApplication`, called by `fertilise_field` handler `registry/field-work.ts:349` |
| `cumulativeBetaUptake`/`betaUptakePeak`/`cropUptakeShapes` have potato curves | source-verified | PASS | `nutrient-demand.ts#cropUptakeShapes:50`, `#cumulativeBetaUptake:475`, `#betaUptakePeak:541`; potato uptake baseline at `:205` (252 kg N/ha ≈ 225 lb/ac) |
| `applyCropNutrientUptake` moves N/P/K and sufficiency | source-verified | PASS | `crop-nutrients.ts#applyCropNutrientUptake:165-225`; called nightly `agronomy.ts:754`; quality `agronomy.ts:1302` |
| `settleCropNutrientsAtHarvest` exports nutrients, capped by soil pool | source-verified | PASS | `crop-nutrients.ts#settleCropNutrientsAtHarvest:290`; called `crop-completion.ts:873` |
| `nitrogenStressFactor` responds at 200 lb/ac target | source-verified | FAIL (unwired) | `yield.ts#nitrogenStressFactor:97`, alias `:177` — only exported via `public/engine*.ts`, no engine caller |
| 200 lb/ac `nitrogen_reference_lb_ac` drives N pricing, not demand/stress | source-verified | PARTIAL | `potato.json:103`; `catalog/economics.ts:127-135`; `crop-completion.ts:483,502-528` uses `base_price`/slope not reference |
| Denitrification/leaching mass balance for fall N on wet ground | source-verified | PASS | `soil.ts#dailyDenitrificationLossKgHa#nutrientMassBalance`; `agronomy.ts:583-596,1012`; observation `observe.ts:583-586` |
| pH correction via lime, K for tuber quality | source-verified | PASS | `soil.ts#applyLime`, `phQualityFactor` at `agronomy.ts:1303`; `soil-grading.ts` lime-stale status `crop-completion.ts:926-945` |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` (`field_id`, `product_id`, `rate_lb_ac`, optional `growth_stage_at_application`, `incorporation_planned`; `field_work`, M/A); `apply_lime`; `input` purchase tools. `REQUIRED_TOOL_ARGS` at `registry.ts:272-276`.
- **Registration/availability predicate.** Unique registrations; phase/domain filter via `availableToolsForState:498`. Fertilizer inventory must exist in state (`registry/field-work.ts:349-383`); worked-fraction/carryover applies (`nutrient-timing.ts`).
- **Handler.** `createFertilizerWorkOrder` binds machine/operator or queues; completion in `crop-completion.ts#applyCropWorkOrderCompletion` converts product rate via `fertilizerNutrientApplication` and applies to soil with timing/incorporation effects.
- **Engine mutation.** Nightly `applyCropNutrientUptake` draws stage-shaped N/P/K with Liebig sufficiency (`crop-nutrients.ts:165-225`), mineralization/top-up (`:216-219`), and exports at harvest capped by soil pool (`crop-completion.ts:873`); denitrification/wet-loss reconciled by `nutrientMassBalance`.
- **Scheduler/Night caller.** `createAgronomySystem:629` runs the per-tick crop pass; nightly passes write `nitrogenProcessFlux` observations (`agronomy.ts:1012`).
- **Persisted state + invariants.** `field.soil.nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `field.cropStand` quality ledger; `state/invariants.ts` non-negative sweeps and crop-stand quality-ledger checks.
- **Observation/alert.** `get_field_status` exposes soil N/P/K, `nitrogenProcessFlux`, `nutrientUptakeKgHa` (`observe.ts:583-591`); no alert for a short 200 lb/ac N target relative to catalog reference.
- **Ledger/NAV settlement.** Fertilizer product cash/exposure posted via `agronomy-charges`/ledger; soil N/P/K carry signed NAV adjustments (`scoring.ts#environmentalQualityBreakdown`); uptake quality multiplies lot value (`crop-completion.ts:1138-1147`).
- **Exact source symbols.** `engine/fertilizer.ts#fertilizerNutrientApplication`, `engine/nutrient-demand.ts#cropUptakeShapes#CropUptakeBaseline#cumulativeBetaUptake#betaUptakePeak`, `engine/crop-nutrients.ts#applyCropNutrientUptake#settleCropNutrientsAtHarvest`, `engine/yield.ts#nitrogenStressFactor`, `engine/soil.ts#dailyDenitrificationLossKgHa#nutrientMassBalance#applyLime`, `tools/registry/field-work.ts#fieldWorkToolEntries`.
- **Evidence class.** Source-verified wiring; 200 lb/ac committed-artifact catalog value; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed/Effective PASS for uptake/export. Effective FAIL for the specific `nitrogenStressFactor` claim. Observable PARTIAL. Settled PASS. F-09 (Medium).

## Stage verdict

**Partially functional.** Nutrient physics is live; the advertised high-N stress response and excess-N maturity penalty are not wired.
