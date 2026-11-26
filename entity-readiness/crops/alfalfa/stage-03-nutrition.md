# Stage 3 — Nutrition: good and bad

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective (partial) · Observable ✓ · Settled ✓ · Repeatable ✓ → **Partially functional** (ALF-05).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** from `src/`; `lat.md/crops.md#Nutrients and fertilizer` and `lat.md/nutrient-herd-detail.md` are **committed-artifact** intent. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Catalog N credit and N reference are both null for alfalfa | `catalog/data/crops/alfalfa.json:44,84` | source-verified | Exposed |
| P/K beta uptake shapes live for alfalfa; `cumulativeBetaUptake`/`betaUptakePeak` consume them | `engine/nutrient-demand.ts#cropUptakeShapes:331`, `#cumulativeBetaUptake:475`, `#betaUptakePeak:541`, `alfalfa` shape `:91-95` | source-verified | Executed |
| Per-tick uptake debits soil N/P/K and returns Liebig sufficiency; called from agronomy night | `engine/crop-nutrients.ts#applyCropNutrientUptake:165-281`; `engine/agronomy.ts:754` | source-verified | Effective |
| Harvest export settles removal at each cut, capped by available soil pool | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest:290-365`; `engine/crop-completion.ts:873-879` | source-verified | Settled |
| **Alfalfa uptake baseline omits `biologicalNitrogenFixationFraction`; `cropNitrogenFixationFraction` defaults to 0, so a 370 kg/ha gross N demand is fully debited to soil** | `engine/nutrient-demand.ts#UPTAKE_BASELINES.alfalfa:219-226` (cf. soybean `:146-147` with 0.6), `#cropNitrogenFixationFraction:429-441`; `crop-nutrients.ts:211-215` | source-verified (source-derived arithmetic) | **Effective ✗** (ALF-05) |
| Harvest N export is 40 lb N per short ton for alfalfa (no N credit offset) | `engine/nutrient-demand.ts#NUTRIENT_REMOVALS.alfalfa:316-321`, `#cropNutrientRemovalKgHa:388`, `#convertYieldUnits:443-472` (`t`≈`short ton`) | source-verified | Effective |
| Soil N loss/leaching and mass balance are read into observation | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `engine/observe-views.ts:1388-1411` (`nitrogenProcessFlux`) | source-verified | Observable |
| Lime and fertilizer work orders consume inventory and post costs; manure setbacks are enforced elsewhere | `engine/crop-operations.ts#applyLime:304`, `#applyFertilizer:146`; `engine/manure-application.ts` | source-verified | Settled |

## Full trace

- **Public tool/action + schema.** `fertilise_field`, `apply_lime`, `order_input`, `get_nutrient_status`, `get_soil_report` (generated/fallback schemas; common args merged by `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`); crop id and rate keys are expressible.
- **Registration/availability predicate.** `TOOL_REGISTRY:380`; field-work tools are not in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485`), so available from opening state.
- **Handler.** Work-order creation (`tools/registry-work-orders.ts#maybeActivateCropWorkOrder`) binds resources; completion handler `engine/crop-operations.ts#applyFertilizerCompletion` / `#applyLimeCompletion`.
- **Engine mutation.** `agronomy.ts:754` calls `applyCropNutrientUptake` with nightly GDD; `crop-completion.ts:873` calls `settleCropNutrientsAtHarvest` at each cut; `soil.ts#applyNutrients`, `#applyLime` mutate pools.
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` executes fertilize/lime orders; `agronomy.ts` night pass advances nutrient state before `finance`.
- **Persisted state and invariants.** `FieldState.soil.{nitrogenKgHa,phosphorusKgHa,potassiumKgHa}`, `field.lime`, `stand.soilNutrientUptakeKgHa`; `assertStateInvariants` each tick (`tick.ts:103`); non-negative pools enforced in `soil.ts`.
- **Observation/alert.** `Observation.fields[].nitrogenProcessFlux`, `nutrientUptakeKgHa` (`observe-views.ts:1549-1557`), `limeStatus`, enabling tool `get_nutrient_status`.
- **Ledger/NAV settlement.** Fertilizer and lime costs post to `fertilizer`/`soil_amendment` accounts (`crop-operations.ts:146,304`); P/K/K sufficiency multiplies `nutrientQuality` into `settledValueFactor` (`crop-completion.ts:1138-1147`) and NAV.
- **Source symbols.** `catalog/data/crops/alfalfa.json:44,84`; `engine/nutrient-demand.ts#UPTAKE_BASELINES.alfalfa:219`, `#cropNitrogenFixationFraction:429`, `#NUTRIENT_REMOVALS.alfalfa:316`; `engine/crop-nutrients.ts#applyCropNutrientUptake:165`, `#settleCropNutrientsAtHarvest:290`; `engine/agronomy.ts:754`; `engine/crop-completion.ts:873`.

## Defects

ALF-05 (High): the benchmark invents an N bill for a crop whose catalog explicitly publishes null N credit and null N reference. `includesBiologicalNitrogenFixation: true` is stored but never read; the only consumed field is `biologicalNitrogenFixationFraction`, absent for alfalfa.
