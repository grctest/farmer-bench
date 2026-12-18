# Stage 3 — Nutrition: good and bad

**Result: partially functional** (P/K uptake, N fixation suppression and the soil
N credit are live; the interseed path banks a flat N credit and the credit-to-next-crop
attribution is partly a history flag).

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| Cover_mix nutrient baselines (N 90, P 30, K 95 kg/ha; 0.3 biological N fixation; returns to organic pool) | `src/farmbench/engine/nutrient-demand.ts#NUTRIENT_BASELINES` (cover_mix row, lines 261–274) | source-verified |
| Beta uptake shapes | `src/farmbench/engine/nutrient-demand.ts#NUTRIENT_UPTAKE_SHAPES` (cover_mix, lines 73–77), `#cumulativeBetaUptake` | source-verified |
| P/K draw + Liebig sufficiency + fixation reduction by soil N | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (lines 225–264), `#cropNitrogenFixationFraction` | source-verified |
| No N bill: null yield/price; fixation fraction reduced by applied N | `cover_mix.json`; `nutrient-demand.ts#cropNitrogenFixationFraction` | source-verified |
| N credit to soil pool on whole-field termination (biomass-scaled) | `src/farmbench/engine/crop-operations.ts#applyCoverTermination`, `#applyCoverTerminationNitrogen` | source-verified |
| Flat intercrop N credit (43 kg/ha ≈ 38 lb/ac) | `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES.cover_mix`, `#terminateIntercrop` (lines 448–462) | source-verified |
| Residue-fate helpers (returned vs removed) | `src/farmbench/engine/soil.ts#residueFateNitrogenCreditKgHa`, `#residueFateWeedSeedbankFactor`, `#residueFateCreditForBiomass` — comment marks them ADVISORY | source-verified |
| Manure plan + denitrification + mass balance | `src/farmbench/engine/soil.ts#applyNutrients`, `#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `src/farmbench/engine/intercropping.ts#grazeCoverCrop` (manure N) | source-verified |

## Complete trace

- **Exposed/Reachable:** `fertilise_field` and `plant_intercrop`/`graze_cover_crop`
  are registered work-order tools. Cover_mix is plantable as a whole-field stand
  (`registry-work-order-planting.ts` lines 744–757 allow null-yield crops with a
  soil-service credit) and as a companion (`plant_intercrop`).
- **Executed:** the per-tick agronomy pass calls `applyCropNutrientUptake` for the
  stand; `coverNitrogenFixationFraction(cover_mix, soilN)` lowers fixation when N is
  applied, so "applying N suppresses fixation" is modeled. P/K use Liebig `min`.
- **Effective:** whole-field `terminate_cover` banks
  `38 lb/ac × 1.12085 × biomassFraction` kg/ha split into nitrate/ammonium pools
  and writes `38 × biomassFraction` lb/ac into field history; `terminateIntercrop`
  instead banks a flat `43 kg/ha` and residue `0.6 × forageKgHa` with **no**
  weed-seedbank change and no service posting.
- **Ledger/NAV:** there is no N bill; only the service credit posts cash
  (stage 10). Manure from grazing credits N at `manureKgHa × 0.02` through
  `applyNutrients`.
- **Observable:** `get_intercrop_status` publishes `nitrogenCreditKgHa` (flat 43);
  `get_field_status` publishes `nitrogenCreditPotentialLbAc` (biomass-scaled) for
  a whole-field stand.

## Findings

- **CM-02 (High, shared with stages 5/10):** the interseed path's N credit is
  biomass-independent and omits weed/service effects.
- **CM-04 (Medium, shared with stage 2):** rotation N-quality carryover is a flat
  flag rather than biomass-attributed.
- Removing residue (`residueFate: 'removed'`) is **not threaded** by the public
  termination tool (`src/farmbench/engine/soil.ts` comment: "ADVISORY until a
  termination caller threads fate"), so "removing the residue forfeits the N
  credit" is documented but not reachable from the tool surface. This is an
  advisory-only seam and is folded into CM-05's documentation remedy rather than
  counted separately.
