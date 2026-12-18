# Stage 5 — Sufficiency

Persona action: trace `phQualityFactor` and `nutrientSufficiency` through `createAgronomySystem` into growth and yield, then read `get_nutrient_status` and `get_field_status`. Verify that pH changes alter persisted soil and production rather than only a recommendation response.

Evidence basis: source-only; seed not probed; `realism_v1`; canonical opening; 365-day horizon. All claims **source-verified** unless stated.

## Evidence matrix

| Item | Source symbol | Consumer | Channel | Class | Gate |
| --- | --- | --- | --- | --- | --- |
| `phQualityFactor` | `engine/soil.ts#phQualityFactor`, `PH_OPTIMAL_BAND = {min:6,max:7}` | `engine/agronomy.ts#createAgronomySystem` at 2019 | multiplies `cropNutrients.nutrientQuality` into `advanceFieldCrop(...).nutrientQuality` — a **production** quality channel folded into daily `dailyQualityProduct` | source-verified | pass |
| `nutrientSufficiency` | `engine/soil.ts#nutrientSufficiency` | `engine/crop-nutrients.ts#applyCropNutrientUptake` (261), `nutrient-demand.ts#nutrientUptakeProfile` (750), `spatial-nutrients-spray-health.ts` (373) | Liebig `min(N,P,K)` uptake fraction, used in growth and in read profiles | source-verified | pass |
| Sufficiency read | `nutrient-demand.ts#nutrientSufficiencyBand` | `get_nutrient_status`, `fieldDecisionProjection#nutrientAdvice`, `observe-views.ts` | `min(nutrientQuality, phQuality)` → `pH limited` / `deficient` / `adequate` / `excessive` | source-verified | pass |
| pH → yield | `advanceFieldCrop` daily quality → `phenology.ts#dailyQualityProduct` → `yield.ts#biologicalYield` → harvest lot value | `crop-completion-harvest.ts#applyHarvestCompletion` | lower pH sufficiency persists as lower stand quality and lower harvested quantity/value | source-verified | pass |
| Separate class ceiling | `soil-grading.ts#soilClassYieldMultiplier`, `#soilGradingQualityFactor` | `crop-completion.ts#applyPlantCompletion` (yield potential), `crop-completion-harvest.ts#applyHarvestCompletion` (grading factor with `soilClass: undefined`) | class ceiling multiplies yield potential, distinct from `phQualityFactor`; stale-lime 0.97 drag lives in `soilGradingQualityFactor` | source-verified | pass |
| Persisted soil truth | `field.soil.ph`, `field.lime`, `field.cropStand.qualityHistory` | `applyLimeWorkOrder`, agronomy tick, `get_field_status`, `get_nutrient_status` | all reads derive from the mutated field seam | source-verified | pass |
| Invariants | `soil.ts#assertSoilState`, `assertNutrientMassBalance`, `state/invariants.ts#assertStateInvariants` | Night close / snapshot reads | pH finite, nutrient pools non-negative and reconciled | source-verified | pass |

## Complete trace (stage 5)

- **Exposed.** No new tool is required: sufficiency is read through `get_nutrient_status` (`observability.ts#get_nutrient_status`) and `get_field_status` (`#getFieldStatus`), both phase `*`. The production channel lives in engine symbols, not a tool.
- **Reachable.** A stand must exist for `nutrientUptakeProfile` to produce rows; `get_nutrient_status` with no stand returns null uptake but still publishes `soil.ph`, `limeStatus`, and `sufficiency` rows defaulted to uptake fraction 1 with `phQuality` from `field.soil.ph`. No gate on the read.
- **Executed.** `createAgronomySystem` computes `cropNutrients` (`applyCropNutrientUptake`, a Liebig `min` of N/P/K sufficiency with burn factors and fruit-set) and passes `cropNutrients.nutrientQuality * phQualityFactor(cropNutrients.soil.ph)` as `nutrientQuality` to `advanceFieldCrop`. That value is one of the multiplicative stress channels combined into the stand's daily quality product; it persists on `field.cropStand.qualityHistory` and is consumed at harvest by `crop-completion-harvest.ts#applyHarvestCompletion` via `biologicalYield`.
- **Effective.** Source arithmetic: raising a field from pH 5.0 → 6.0 moves `phQualityFactor` from 0.7 → 1.0, so the nutrient-quality channel rises by up to ~43% and harvested quantity/value rise correspondingly (subject to water, pest and other factors). Lowering pH below 6 has the reverse effect. The change is a real persisted production mutation, not a response-only value.
- **Observable / recoverable.** `get_nutrient_status.sufficiency.<nutrient>` carries the `nutrientSufficiencyBand` word; `get_field_status` publishes `ph`, `limeStatus` and `crop` stage; `fieldDecisionProjection#nutrientAdvice` publishes the same profile with `basis: 'advisory-projection'`, `settlementInput: false`. A `pH limited` word names the limiter and `enablingTool: 'apply_lime'` is present on the lime card.
- **Settled / durable.** Quality history and soil pH persist on the field seam; harvest settlement converts them to a graded lot and ledger value once (idempotency keyed by order id). NAV reads cash/inventory from the ledger (`scoring.ts#computeNav`), so the production gain reaches score through cash, not a parallel multiplier.
- **Repeatable / economic.** The channel is recomputed each tick from persisted soil, so repeated pH changes are reflected without stale caches. At the canonical opening, however, pH 6.5 already yields `phQualityFactor = 1`, so raising it to 6.8 changes nothing (LP-06) — the mechanism is live but has no headroom in the default farm.

## Findings touching this stage

- LP-06 (High, economic): the live pH→quality channel exists, but the canonical opening starts at pH 6.5 inside the optimal band, so the persona cannot demonstrate a sufficiency or yield lift. This is a source-derived economic impossibility, not a technical break.
- LP-07 (Medium): a surface-lime-then-till field is stamped `incorporated` while only ~0.5 of the pH gap has been credited, so the sufficiency read and the stamp can disagree about how much correction occurred.

**Stage verdict: Fully functional (source-verified)** for the mechanism; economic consequence reported separately.
