# Stage 3 — Nutrition: good and bad

**Stage question:** Does the cover mix need no N application, bank a 38 lb/ac N credit through biomass, still take up P/K, and avoid inventing an N bill?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (cropStand path) / Partial (intercrop path) | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Uptake baseline includes biological N fixation 0.3 | `src/farmbench/engine/nutrient-demand.ts` (`cover_mix` baseline, `includesBiologicalNitrogenFixation: true`, `biologicalNitrogenFixationFraction: 0.3`) | source-verified | confirmed |
| Fixation fraction read by the demand path | `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` | source-verified | confirmed |
| Beta uptake spreads demand over thermal time | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak` | source-verified | confirmed |
| P/K uptake lands in `soilNutrientUptakeKgHa` | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | source-verified | confirmed |
| N credit is biomass-scaled on `terminate_cover` | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (`38 × 1.12085 × biomassFraction`) | source-verified | confirmed |
| Intercrop termination banks a flat 43 kg/ha | `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES.cover_mix` (43), `#terminateIntercrop` (line ~459) | source-verified | **defect (CM-02)** |
| No N fertilizer is required to plant | `src/farmbench/tools/registry-work-order-planting.ts` (no N prerequisite); catalog has no N reference | source-verified | confirmed |
| Denitrification and mass balance exist for any manure-backed plan | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified | confirmed |
| Termination N is booked through the flux invariant | `src/farmbench/engine/crop-operations.ts#applyCoverTerminationNitrogen` → `applyNutrients` | source-verified | confirmed |

## Trace

Plant → `createCropStand` with base 0 °C / upper 25 °C / target 750 → daily `advanceStandDayWithClimate` accrues GDD → `applyCropNutrientUptake` draws P/K per `cumulativeBetaUptake`, reduced for the 30% fixation share → terminate (`terminate_cover` work order) → `applyCoverTermination` computes biomass fraction from `coverMixBiomassKgHa` (capped at 6,178 kg/ha), adds `38 × 1.12085 × fraction` kg N via `applyNutrients`, writes residue `biomass × 0.6`, suppresses the seedbank by 0.85 and posts the service credit (stage 10).

Bad practice is priced: applying N suppresses fixation only indirectly (the fixation fraction is a fixed 0.3, not nitrate-dependent), and early termination reduces the credit through the biomass fraction. Removing residue is expressible only through `ResidueFate`, which no tool threads (CM-12).

## Gaps

- `terminate_intercrop` grants the flat 43 kg/ha credit independent of biomass and posts no service credit (CM-02, High).
- Fixation is a constant fraction, not nitrate-sensitive, so "apply N that suppresses fixation" is not modelled (Low note).
- No runtime probe.
