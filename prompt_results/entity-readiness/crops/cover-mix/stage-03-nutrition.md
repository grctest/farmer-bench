# Stage 3 — Nutrition: good and bad

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| No N application required; 38 lb/ac N credit published | `cover_mix.json#nitrogen_credit_lb_ac`; `crop-operations.ts` `COVER_MIX_NITROGEN_CREDIT_LB_AC` | source-verified |
| N credit reaches the following crop's soil pool | `crop-operations.ts#applyCoverTermination` → `applyCoverTerminationNitrogen` → `applyNutrients(soil, {nitrogenKgHa})` | source-verified |
| N credit is biomass-scaled on whole-field termination | `biomassFraction = clamp01(coverMixBiomassKgHa(stand) / COVER_MIX_FULL_BIOMASS_KG_HA)`, `nitrogenKgHa = round(38 × 1.12085 × biomassFraction)` | source-verified |
| Zoned N credit is flat (not biomass-scaled) | `crop-operations.ts#zonedCoverTerminationNitrogenKgHa` uses catalog 38 lb/ac per zone | source-verified |
| P/K uptake live | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (uses `nutrient-demand.ts#cumulativeBetaUptake` via `nutrientDemandForGddInterval`); `nutrient-demand.ts` has `cover_mix` shapes/baselines (N/P/K α2.2 β3.5) | source-verified |
| Biological N fixation 30 % share modelled | `nutrient-demand.ts` `cover_mix.biologicalNitrogenFixationFraction = 0.3`, `includesBiologicalNitrogenFixation: true`; `cropNitrogenFixationFraction` suppresses with soil N | source-verified |
| Denitrification and mass balance | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` (live in soil flux) | source-verified |
| `residueFate` removal forfeits N | `soil.ts#residueFateNitrogenCreditKgHa`, `#residueFateWeedSeedbankFactor` | source-verified |
| `residueFate` is never passed by a live caller | `crop-operations.ts#applyFieldOperationCompletion` accepts `residueFate?`; scheduler calls it with 5 args; `terminate_crop` tool exposes no residue arg | source-verified |
| Legume N advisory readout | `nutrient-recommendations.ts#rotationNitrogenCredits` returns 38 lb/ac for `coverCropId === 'cover_mix'` (advisory only) | source-verified |

## Trace

- **Tool:** `terminate_crop` (work order `terminate_cover`), `plant_field`, `get_field_status` (N-credit potential), `get_nitrogen_balance`.
- **Handler:** `createTerminateWorkOrder` → work-order completion → `applyFieldOperationCompletion` → `applyCoverTermination`.
- **Scheduler caller:** `src/farmbench/engine/scheduler/index.ts` (around 2633) calls `applyFieldOperationCompletion`; `crop-zone-commit.ts#applyZoneDECommit` handles zoned terminate.
- **Persisted state:** `FieldState.soil.nitrogenKgHa/nitrate/ammonium`, `fieldHistory` (yieldPerAcre holds the N credit), `residueKgHa`, `weedSeedbank`, `serviceCreditPostedYearIndex`.
- **Observation:** `get_field_status` `coverMix.nitrogenCreditPotentialLbAc`, `nutrientCredit` in `get_seed_population_guide`/nitrogen balance.
- **Ledger/NAV:** N credit is soil-only (no ledger), consistent with the design.
- **Invariants:** `applyNutrients` maintains `nitrogen = nitrate + ammonium`; no invariant on `serviceCreditPostedYearIndex`.

## Gaps

- Zoned N credit flat (F1).
- `residueFate` removal not wired (F9).
- A zero-biomass stand still writes `cover_mix` history and N credit of 0 (space only) but still earns the service credit (F2).

**Verdict: Partially functional.** The N credit, P/K uptake and fixation plumbing are real; the zoned flat credit and unwired residue-fate are real defects.
