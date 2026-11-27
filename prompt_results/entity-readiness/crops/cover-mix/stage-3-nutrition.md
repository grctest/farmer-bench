# Stage 3 — Nutrition: good and bad

Determines whether the 38 lb/ac N credit reaches the following crop's soil pool, whether P/K uptake moves into the stand without inventing an N bill, and whether fixation/manure/setback paths behave for a legume-rich mix.

## Persona question

Does a crimson-clover-rich mix fix N, scavenge P/K, and deliver 38 lb/ac N to the soil at termination, without creating an N application bill or overdrawing the pool?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| `nitrogen_credit_lb_ac:38` is a live catalog field | source-verified | `catalog/data/crops/cover_mix.json:60`; `catalog/schemas.ts:198-201` | Pass (field) |
| Harvest-termination credits 38 lb/ac (×1.12085 kg/ha) to soil N + nitrate | source-verified | `engine/crop-completion.ts#applyHarvestCompletion:764-786` | **Fail (CM-02)** — path unreachable (`UNPRICED_CROP`, `registry-work-order-harvest.ts:78-90`) |
| Public `terminate_crop` credits N via `coverCropNitrogenCredit(biomassKgHa)` | source-verified | `engine/crop-operations.ts#applyCoverTermination:962-998`; `engine/soil.ts#coverCropNitrogenCredit:891` | **Fail (CM-02)** — biomass is 0 for a planted cover_mix stand |
| Cover_mix P/K/N uptake shapes and 2.5 dry t/ac baseline exist | source-verified | `engine/nutrient-demand.ts:60-64,227-234,#cropUptakeShapes:331,#cropPotentialNutrientUptakeKgHa:341` | Pass (metadata) |
| `applyCropNutrientUptake` / `cumulativeBetaUptake` move P/K into the stand | source-verified | `engine/crop-nutrients.ts#applyCropNutrientUptake:165-234`; `engine/nutrient-demand.ts#cumulativeBetaUptake:475` | **Fail (CM-08)** — yield scale 0 (null yield) ⇒ zero uptake |
| Biological N fixation fraction for the legume component | source-verified | `engine/nutrient-demand.ts#cropNitrogenFixationFraction:429`, `cover_mix` baseline lacks `biologicalNitrogenFixationFraction` (`:227-234`) | **Fail (CM-08)** — fixation = 0 |
| Manure-backed plan / denitrification / mass balance | source-verified | `engine/soil.ts#dailyDenitrificationLossKgHa:880`, `#nutrientMassBalance:899`; `engine/intercropping.ts#grazeCoverCrop:312-314` (manure N on companion graze) | Partial (general helper; not a cover_mix plan) |
| N application suppresses fixation | source-verified | no cover-mix-specific rule found | Fail (unmodeled) |

## Full trace

- **Public tool/action + schema:** `fertilise_field` (work order, `field_id`/`product_id`/`rate_lb_ac`), `terminate_crop` (`field_id`), `harvest_field` (`field_id`). No "no-N cover mix" plan tool.
- **Registration/availability predicate:** `tools/registry.ts#REQUIRED_TOOL_ARGS:258-313` (`terminate_crop:282`, `fertilise_field:272`); `#TOOL_BY_NAME:432`; `#availableToolsForState:498`.
- **Handler:** `createPlantingWorkOrder` (`registry-work-order-planting.ts:385`) computes population from `seed_rates[0]`; `createFertilizerWorkOrder` posts nutrient work; no cover-mix nutrition tool.
- **Engine mutation:** nightly `applyCropNutrientUptake` (`crop-nutrients.ts:165`) scales all nutrients by `cropNutrientYieldScale` (`nutrient-demand.ts:363-385`). For cover_mix, stand `yieldPotentialPerAcre = 0` (`crop-completion.ts:577-578`), so scale = 0 and `nitrogen/phosphorus/potassium` uptake = 0. At `terminate_cover`, `applyCoverTermination` reads `field.forageKgHa ?? field.residueKgHa ?? 0`; a planted cover_mix stand never sets `forageKgHa`, so N credit = 0. At harvest-termination, credit is the flat catalog 38 lb/ac but that order is rejected as `UNPRICED_CROP` by `createHarvestWorkOrder` (`registry-work-order-harvest.ts:78-90`).
- **Scheduler/Night caller:** `engine/scheduler/index.ts:1623` calls `applyFieldOperationCompletion` (cover termination) then `:1674` `applyCropWorkOrderCompletion`.
- **Persisted state + invariants:** `applyNutrients` / `applyCoverTerminationNitrogen` keep N pools balance-valid (`soil.ts#nutrientMassBalance:899`); crediting zero preserves invariants but delivers no benefit. `cropping` N bill is never created for cover_mix (correct), but neither is fixation (incorrect).
- **Observation/alert:** `get_nitrogen_guidance` reports residue/manure credits (`tools/registry/observe.ts:728-739`) but not the 38 lb/ac cover credit; no alert warns that termination delivered zero N.
- **Ledger/NAV settlement:** no cash from nutrients; N credit would only affect next crop's yield/quality, which is unreachable here.
- **Exact source symbols:** `crop-completion.ts:577,764-786`; `crop-operations.ts:962-998`; `soil.ts:880,891,899`; `nutrient-demand.ts:60,227,331,341,363,429,475`; `crop-nutrients.ts:165-234`; `registry-work-order-harvest.ts:78-90`.
- **Evidence class:** source-verified; no runtime probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Partial | Fertilize/terminate tools exist; no cover-mix nutrition tool. |
| Reachable | Partial | Terminate reachable; the 38 lb/ac harvest path is refused. |
| Executed | Fail | Termination executes but mutates zero N. |
| Effective | **Fail** | No N credit, no P/K uptake, no fixation (CM-02, CM-08). |
| Observable/recoverable | Fail | Zero-credit outcome not disclosed. |
| Settled/durable | Fail | Nothing durable reaches the next crop's soil pool. |
| Repeatable/economical | Fail | Repeating the mix cannot build soil N. |

## Stage verdict

- Technical support: **Not functional** — the central nutrient loop is inert.
- Economic viability: **Not verifiable** — no credit posts, no counterfactual run.
