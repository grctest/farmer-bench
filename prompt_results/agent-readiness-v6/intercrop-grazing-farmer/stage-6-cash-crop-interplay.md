# Stage 6 — Cash-crop interplay

**Stage verdict: Partially functional.** The competition window is live and caller-neutral; termination N reaches soil and crop uptake. The **Effective** gate still fails on the second N authority / skipped rye immobilization (F-60-02).

Trace `intercropFactor` into `createAgronomySystem` for the early competition window, and termination N/residue into soil, yield and quality. Check `cerealRyeImmobilizationPenaltyLbAc` and `applyCropNutrientUptake` callers; do not assume the companion credit and the standard cover-crop credit compose identically.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `intercropFactor` is called by the agronomy tick's daily quality product | source-verified | `src/farmbench/engine/agronomy.ts#createAgronomySystem` line 1846, multiplied with `amendmentUptakeFactor`, `perennialBlockFactor`, `protectedYieldFactor`, hail/flood factors |
| Competition applies only for age ≤ 60 days, then returns exactly 1 | source-verified | `src/farmbench/engine/intercropping.ts#intercropFactor` lines 494–507; profile factors clover 0.93, vetch 0.95, rye 0.97, oats 0.9, cover_mix 0.6 |
| No caller can supply a custom credit/forage/competition value | source-verified | all values come from `INTERCROP_PROFILES` (engine constant); `plant_intercrop`/`terminate_intercrop` handlers read only ids; `lat.md/crops.md` §Intercropping |
| `applyCropNutrientUptake` has a live settlement caller | source-verified | `src/farmbench/engine/agronomy.ts` line 1433 (`applyCropNutrientUptake(amendedSoil, field.cropStand, cropGdd)`) |
| `applyCropNutrientUptake` credits OM mineralization, caps soil debit at pool, uses Liebig min | source-verified | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` line 189; `lat.md/nutrient-herd-detail.md` §Uptake shapes; `lat.md/crop-operations.md` §Nutrient uptake and settlement |
| Companion termination N uses a separate authority | source-verified | `engine/intercropping.ts#terminateIntercrop` line 454 vs `engine/soil.ts#coverCropNitrogenCredit` used by `crop-operations.ts` line 1490 |
| `cerealRyeImmobilizationPenaltyLbAc` has no settlement caller | source-verified | only caller `nutrient-recommendations.ts#cornNitrogenRecommendation` line 654; consumers are advisory (`authoritativeCreditedNRecommendation` → `registry-work-orders.ts#createFertilizerWorkOrder` guidance, `registry/observe.ts` read) |
| Standard cover termination honors `ResidueFate`; companion path does not | source-verified | `soil.ts#residueFateNitrogenCreditKgHa` doc 973; `crop-operations.ts#applyFieldOperationCompletion` accepts optional `ResidueFate` (`lat.md/crops.md` line 17); companion path passes none |
| New remediation symbols are live | source-verified | `agronomy.ts#etWaterQualityCounterfactual` called by `#etWaterQualityFactor` line 190 (`lat.md/crops.md` line 50); `soil.ts#coverFractionForField`, `#nitrateLeachingKgHa`, `#runoffForField` called from `agronomy-field-weather.ts` lines 300/356 and `tools/registry/observability.ts` lines 2536/2552/2698 |
| Committed counterfactual evidence exists but is seed-3 / persona-generic | committed-artifact | `docs/reference/scripted-year-baseline.json`; `lat.md/scoring.md` §Evidence and counterfactual lenses — not applicable to this persona or seed 1 |

## Complete trace

- **Public tool/action.** None of this stage is a separate tool. The mutation surfaces are `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop` (stages 2–4); the competition and nutrient effects are consumed by the ordinary agronomy tick. Advisory reads: `get_intercrop_status.qualityFactor`, `get_soil_report`, `get_field_status`, fertilizer-order guidance via `authoritativeCreditedNRecommendation`.
- **Registration/availability.** `intercropFactor` and `terminateIntercrop` are engine helpers, not tools; the MRTN read is `src/farmbench/tools/registry/observe.ts#observeToolEntries` (phase `*`).
- **Handler.** Not applicable; effect is in the tick.
- **Engine mutation.** `createAgronomySystem` builds each field's daily `physicalQuality` product, multiplying in `intercropFactor(field, completedClock)`; this re-prices the standing cash crop for the first 60 companion days (or permanently 1 after that/termination). Termination writes `field.soil` N and `field.residueKgHa`; later ticks draw N through `applyCropNutrientUptake`, which converts N/P/K to sufficiency and caps the debit at the pool.
- **Scheduler/Night caller.** `createAgronomySystem` is the canonical tick system (`lat.md/simulation.md#Tick ordering`); `applyCropNutrientUptake` runs inside it. There is no scheduler work order for intercrop competition or N credit.
- **Persisted state and invariants.** `field.intercrop`, `field.soil`, `field.residueKgHa`, `field.cropStand`; invariants at `invariants-extra.ts` lines 548–565 and the soil-pool flux invariant (`lat.md/crops.md` line 17, `soil.ts#applyNutrients`).
- **Observation/alert.** `get_intercrop_status.qualityFactor` shows the current competition multiplier; `get_soil_report`/`get_field_status` show N state; MRTN guidance reports the immobilization penalty only in the fertilizer recommendation, not as a soil state change.
- **Ledger/NAV settlement.** No direct posting from competition or N credit. Growing-crop value (`src/farmbench/engine/crop-valuation.ts#growingCropValueCents`) and harvest yield inherit the quality product; soil N reaches NAV through `environmentalQualityBreakdown.soilQualityCents`. The immobilization penalty never reduces soil N or yield, so a late-terminated rye companion is over-credited in both the recommendation guidance (where the penalty is advisory) and settlement (where it is absent).
- **Exact source symbols.** `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `#etWaterQualityFactor`, `#etWaterQualityCounterfactual`, `applyCropNutrientUptake` call at line 1433; `src/farmbench/engine/intercropping.ts#intercropFactor`, `#INTERCROP_PROFILES`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest`; `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `#residueFateNitrogenCreditKgHa`, `#applyNutrients`, `#coverFractionForField`, `#nitrateLeachingKgHa`, `#runoffForField`; `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc`, `#cornNitrogenRecommendation`, `#authoritativeCreditedNRecommendation`; `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`.
- **Evidence class.** source-verified; reference artifact cited as committed-artifact only.

## Composition check (source-verified)

| Path | N authority | Residue fate | Rye immobilization | Composes with companion? |
|---|---|---|---|---|
| `terminate_intercrop` direct | `INTERCROP_PROFILES[id].nitrogenCreditKgHa` via `applyNutrients` | ignored (always returns biomass × 0.6) | not applied | — |
| `terminate_crop` work order (`applyFieldOperationCompletion`) | `soil.ts#coverCropNitrogenCredit(biomass, 3%)` | optional `ResidueFate` honored | not applied | No — different number, no shared marker |
| MRTN fertilizer guidance (`cornNitrogenRecommendation`) | `authoritativeCreditedNRecommendation` | n/a | `cerealRyeImmobilizationPenaltyLbAc` added to recommendation | Advisory only; never changes soil or NAV |

A single field can therefore receive the companion N credit and later the standard cover credit, with no single-writer marker, and the rye penalty exists only in text.

## Gate assessment

- **Exposed / Reachable / Executed** — pass (effects flow from stages 2–4 through the live tick).
- **Effective — FAIL** (F-60-02): the companion credit and the standard cover credit are different authorities with no composition rule; rye immobilization is advisory only.
- **Observable and recoverable — pass** (competition multiplier and soil N are readable).
- **Settled and durable — pass** (soil/field state persists; no caller-controlled value enters the quality product).
- **Repeatable and economical — partial** (competition cost is real and time-bounded; N benefit is overstated for late rye termination).

## Findings raised here

- **F-60-02 (Low)** — see [findings-and-fixes.md](findings-and-fixes.md).
