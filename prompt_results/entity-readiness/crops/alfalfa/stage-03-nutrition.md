# Stage 3 — Nutrition: good and bad

**Stage verdict:** Fully functional for the nitrogen-fixing contract. Alfalfa fixes its own N,
still draws and exports P/K, and pays the pH/lime/timing penalties. No N-credit inflation.

## Public tool/action and schema

| Tool | Action | Notes |
|---|---|---|
| `fertilise_field` | `fertilise_field` | books N/P/K/lime orders (`field-work.ts:598`) |
| `get_nitrogen_balance` | read | field nutrient readout |
| `get_field_status` | read | publishes nutrient sufficiency and pH |
| `get_fertilizer_plan` / `get_crop_guide` | read | rate guidance / catalog N fields |

Alfalfa's catalog `nitrogen_credit_lb_ac` and `nitrogen_reference_lb_ac` are both `null`, so no
automatic N bill or credit is fabricated. The N guidance that exists
(`ALFALFA_NITROGEN_CREDIT_BANDS` in `nutrient-recommendations.ts`) is for the **following** crop,
not for an alfalfa stand.

## Closed loop trace

| Step | Symbol | Evidence |
|---|---|---|
| Uptake shape | `cropUptakeShapes` (`nutrient-demand.ts:104`) has alpha/beta for N, P, K | source-verified |
| Beta CDF distribution | `cumulativeBetaUptake` (`:613`), `betaUptakePeak` (`:679`) | source-verified |
| In-season uptake | `applyCropNutrientUptake` called from `agronomy.ts` tick; N credit at `crop-nutrients.ts:344` yields `cropNitrogenFixationFraction('alfalfa') = 1`, so N demand is zero while P/K still draw | source-verified |
| Fixation fraction | `cropNitrogenFixationFraction` (`nutrient-demand.ts:521`) reads `biologicalNitrogenFixationFraction: 1` and is suppressed by abundant soil N | source-verified |
| Harvest export | `settleCropNutrientsAtHarvest` (`crop-nutrients.ts:333`) multiplies N removal by `(1 - fixation)` = 0; P/K removal exported | source-verified |
| P/K removal per ton | `NUTRIENT_REMOVALS.alfalfa`: 40 lb N, 12 lb P2O5, 45 lb K2O per short ton (`nutrient-demand.ts:374`) | source-verified |
| Lime staleness | `limeStaleStatus` / `LIME_STALE_DAYS_WITHIN_HORIZON` in `soil-grading.ts`; 3% yield drag via `limeStalenessYieldFactor` | source-verified |
| pH factor | `phQualityFactor` folded into `nutrientQuality` (`agronomy.ts:2052`) | source-verified |
| Denitrification | `dailyDenitrificationLossKgHa` and `nutrientMassBalance` in `soil.ts`; wet ground + high N costs N | source-verified |
| Manure setbacks | `manureSetbackCheck` in `spatial-nutrients-spray-health.ts:1055` / `manure-storage.ts:1007` | source-verified |

## Persistence and invariants

Soil pools persist on `field.soil` (nitrate/ammonium/P/K) and are reconciled by
`nutrientMassBalance`; nutrient settlement is order-keyed so replay does not double-debit.
`assertStateInvariants` runs each tick (via `runTick`) over the field/soil hub.

## Observation

`get_field_status` / `get_nitrogen_balance` publish nutrient sufficiency rows, and the
field-decision projection raises lime-staleness and pH advice. No N-budget is invented for
alfalfa because both N catalog fields are null.

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| No invented N bill or auto-credit for alfalfa | pass | source-verified |
| `applyCropNutrientUptake` moves P/K with N fixed | pass | source-verified |
| `cumulativeBetaUptake`/`betaUptakePeak` live | pass | source-verified |
| `settleCropNutrientsAtHarvest` debits P/K per cut, N=0 | pass | source-verified |
| Lime pH correction + stale-lime drag live | pass | source-verified |
| Wet-ground N loss (`dailyDenitrificationLossKgHa`) | pass | source-verified |
| Manure setbacks respected | pass | source-verified |
| N fixation suppressed only by soil N (state-derived) | pass | source-verified |

## Bad practice priced

- Assuming a large N application helps: fixation already supplies N, and excess soil N only
  raises burn/leaching (and N is not credited in the alfalfa N balance).
- Stale lime on an acidic stand: `limeStalenessYieldFactor` 3% drag plus `phQualityFactor`.
- Fall nutrient application on wet ground: denitrification loss / nitrate decay.

## Gaps

None specific to nutrition. The double-count case is handled: `settleCropNutrientsAtHarvest`
reuses `soilNutrientUptakeKgHa`, so only the net removal above in-season uptake is exported.
