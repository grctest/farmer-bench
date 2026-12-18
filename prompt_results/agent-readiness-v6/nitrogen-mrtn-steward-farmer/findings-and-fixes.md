# Findings and fixes

**Evidence basis:** rulesetId `realism_v1`; opening scenario `standard` (opening seed `''`); horizon 365 days / 1,460 ticks; no run seed fixed; no dispatcher probe or test run was authorized. Every finding is **source-verified** unless labelled otherwise.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material friction), **Low** (localized schema/document/helper drift).

No Critical finding was established.

---

## N29-R1 - `fallPlan` is accepted but ignored; the fall-adjusted rate is unreachable

- **Severity:** High
- **Status:** open (matches the prompt's "Still open" note)
- **Evidence:** `src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation` computes `fallAdjustedLbNPerAcre` only when `input.fallPlan` is defined. `#fallNitrogenAssessmentFromState` has zero callers (`rg fallNitrogenAssessmentFromState src`). `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` never reads `fallPlan`/`fall_plan`, does not include it in its `ignoredCallerArgs` echo, and never passes it to `authoritativeCreditedNRecommendation`. The provider schema still advertises `fallPlan`/`fall_plan` through `src/farmbench/tools/input-schema-fallbacks.ts` common keys.
- **Impact:** an agent-supplied fall plan is silently discarded and the advertised fall-adjusted rate can never be produced.
- **Fix:** in `createFertilizerWorkOrder`, build a `FallNitrogenPlan` from state (`state.clock.day`, `field.soil.temperatureC`, persisted form, rate, inhibitor record, and observed spring precipitation via `wetSpringRetentionFromHistory`) and pass it into `authoritativeCreditedNRecommendation`; if a caller `fallPlan` must stay unsupported, echo it in `ignoredArgs` and remove it from the advertised schema.
- **Positive regression:** a day-280 `fertilise_field` order returns `fallAdjustedLbNPerAcre` above `recommendedLbNPerAcre` and warns on wet-spring loss.
- **Negative regression:** a day-120 spring order returns `fallAdjustedLbNPerAcre: null` and is unaffected by any caller-supplied fall plan.

## N29-R2 - MRTN guidance cannot bind in the canonical one-year opening

- **Severity:** High
- **Status:** new
- **Evidence:** the canonical opening is one 40-acre field with no `fieldHistory` and no stand (`src/farmbench/engine/scenario.ts#buildStartingState`, `baseField`). `createFertilizerWorkOrder` computes the credited MRTN recommendation only inside `if ((currentCropId === 'corn' || currentCropId === 'corn_early') && productId === 'fertilizer-n' && recommendationPreviousCrop in {corn,soybean,alfalfa})`, where `currentCropId = field.cropStand?.cropId` and `recommendationPreviousCrop` comes from `field.fieldHistory`. In year one both are undefined, so the branch is unreachable; only the read tool with a caller-invented `previousCropId` is reachable.
- **Impact:** the persona's central loop - right-rate N from rotation credits - cannot run in the scored 365-day opening; the engine never even warns about an under-fed corn crop.
- **Fix:** derive the previous crop from `fieldHistory` (and the opening scenario) even when no stand exists, accept the intended crop at booking time, and compute the credited recommendation for pre-plant N orders; or seed the standard opening with a prior-season history row. If no rotation basis exists, return an explicit `no_rotation_basis` advisory instead of silence.
- **Positive regression:** pre-plant corn on a field whose history ends in soybean returns rate 148 and warns when the order rate is below it.
- **Negative regression:** a field with no history returns `no_rotation_basis` and never a fabricated band.

---

## V29-04 - MRTN readout and fertilizer builder compute the nitrate credit differently

- **Severity:** Medium
- **Status:** open (matches the prompt's "Still open" note)
- **Evidence:** `src/farmbench/tools/registry/observe.ts:771` calls `soilTestNitrateCredit(test, clock, field.cropStand !== undefined)`. `src/farmbench/tools/registry-work-orders.ts:1620` calls it with `false` and then always applies `nitrateCreditDecay(kg/ha -> lb/ac, ageDays, halfLifeDays)` at 1625-1632. `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` returns `freshnessFactor = 1` when not growing and `0.5^(age/30)` when growing.
- **Impact:** on an unplanted field (pre-plant or fall) the readout shows an undecayed credit while the builder halves it per 30 days; the agent cannot reproduce the builder's credited rate. With a growing stand the two coincide.
- **Fix:** use the same call in both places - either `soilTestNitrateCredit(test, clock, field.cropStand !== undefined)` in the builder without the extra decay, or the same explicit decay in both - and expose the chosen basis in both outputs.
- **Positive regression:** for planted and unplanted fields the readout `rateLbNPerAcre` equals `creditedRecommendation.rateLbNPerAcre`.
- **Negative regression:** a 60-day-old test contributes exactly one half-life of decay, never two.

## N29-M1 - Soybean/alfalfa credit-band constants are production-dead

- **Severity:** Medium
- **Status:** new
- **Evidence:** `src/farmbench/engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND` and `#ALFALFA_NITROGEN_CREDIT_BANDS` are referenced only by `tests/unit/engine/nutrient-credits-quality.test.ts`; production uses `SOYBEAN_NITROGEN_CREDIT_LB_AC` and `ALFALFA_NITROGEN_CREDIT_LB_AC` instead.
- **Impact:** the published bands and the settled credits can drift silently.
- **Fix:** make `legumeNitrogenCreditLbAc` and the embedded soybean credit read the band constants (e.g. band midpoint), or delete the bands and keep one scalar authority.
- **Positive regression:** changing a band value changes the recommendation.
- **Negative regression:** a test asserts the band midpoint equals the scalar credit so they cannot diverge.

## N29-M2 - Split-N stage tags are caller labels, not stand-derived

- **Severity:** Medium
- **Status:** new
- **Evidence:** `src/farmbench/tools/registry-work-orders.ts:1492-1509` accepts `growthStageAtApplication` from input after only an enum check; `src/farmbench/engine/crop-operations.ts#nitrogenRetentionEfficacyForOrder` feeds the tags into `splitNitrogenEfficacy`. A queued stand stage is never compared with the tag.
- **Impact:** two same-day passes tagged `pre_plant` and `side_dress` earn efficacy 1.0 without a real split; the documented split reward is economically exploitable.
- **Fix:** validate the tag against the stand stage (or derive it) in `createFertilizerWorkOrder`; keep the tag for the efficacy calculation only when it is consistent with state.
- **Positive regression:** pre-plant + genuine side-dress earns 1.0.
- **Negative regression:** two passes in the same stand stage cannot exceed 0.75 even with different tags.

## N29-M3 - Urea rain-volatilization penalty is unreachable; incorporation is caller-trusted

- **Severity:** Medium
- **Status:** new
- **Evidence:** `src/farmbench/engine/crop-operations.ts#nitrogenRetentionEfficacyForOrder` calls `ureaIncorporationEfficacy({ ..., rainMmBeforeIncorporation: 0 })`, so the 0.55 branch (>= 15 mm) can never fire; `src/farmbench/engine/nutrient-timing.ts#ureaIncorporationEfficacyFromHistory` has no production caller. `incorporationPlanned` is a caller boolean.
- **Impact:** unincorporated urea always loses 0.8 (never 0.55), and an agent can claim incorporation without any executed tillage pass.
- **Fix:** thread observed rainfall (`precipMmBeforeDay` over weather history) into the completion path and bind incorporation to a completed tillage/pass record rather than a caller flag.
- **Positive regression:** unincorporated urea followed by 20 mm rain settles at 0.55.
- **Negative regression:** incorporated urea settles at 1.0 regardless of rain.

## N29-M4 - Worn-spreader actual rate is disclosed but never settled

- **Severity:** Medium
- **Status:** new
- **Evidence:** `src/farmbench/tools/registry-work-orders.ts` computes `spreaderUniformityOutcome` and returns `actualRateLbPerAcre` in tool data (line ~1922), but persists `rateLbPerAcre: rateValue` in `WorkOrderEffectData` and `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` consumes `effectData.rateLbPerAcre` for both inventory and soil. `lat.md/crops.md`/`crop-operations.md` claim the record carries the actual metered rate.
- **Impact:** a worn spreader silently delivers the planned rate to the soil; the agent is told the opposite.
- **Fix:** persist the metered rate (e.g. `meteredRateLbPerAcre`) and consume it in `applyFertilizerWorkOrder`, or refuse the order below a uniformity threshold.
- **Positive regression:** a worn spreader draws and applies 62% of the planned rate.
- **Negative regression:** a calibrated spreader is byte-identical to today.

## N29-M5 - Nutrient timing is checked at booking only, not at activation/completion

- **Severity:** Medium
- **Status:** new
- **Evidence:** `fallNitrogenOrderCheck` has one caller (`src/farmbench/tools/registry-work-orders.ts:1792`) and `isTopDressPastCutoff` is checked in the same booking path; `src/farmbench/engine/scheduler/work-orders.ts#activateWorkOrder` and `#resumeWorkOrder` contain no nutrient-timing hook.
- **Impact:** a queued fall-N order can activate after the soil warms, and a top-dress order can complete after flowering, with the booking-time verdict frozen into `effectData`.
- **Fix:** re-run `fallNitrogenOrderCheck`/`isTopDressPastCutoff` in `activateOperationWorkOrder` (or at completion) against the current clock, soil and stand stage; pause with an actionable reason/tool on failure.
- **Positive regression:** an order booked on day 273 is re-gated when activated on day 280.
- **Negative regression:** an in-window order activates unchanged.

## N29-M6 - Manure N credit does not match the N applied to soil

- **Severity:** Medium
- **Status:** new
- **Evidence:** `src/farmbench/engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre` credits `yearOneAvailableNitrogenLb / record.acres * efficacy`. `src/farmbench/engine/manure-application.ts#calculateManureNutrients` gives soil `(yearOneAvailable - volatilized) / fieldAcres` (times efficacy in the handler). See stage 6.
- **Impact:** surface-broadcast manure is over-credited by up to 1.67x in every MRTN read, and partial-acre applications are over-credited by `fieldAcres/acres`.
- **Fix:** store and consume one field-average settled N basis (or the record's applied N per field acre) in the helper.
- **Positive regression:** MRTN credit equals the N the soil received for whole-field and partial applications.
- **Negative regression:** immediate incorporation at whole field is unchanged within rounding.

## N29-M7 - Soybean harvest banks legume N while the MRTN already embeds it

- **Severity:** Medium
- **Status:** new
- **Evidence:** `src/farmbench/engine/crop-completion-harvest.ts:840-860` adds `crop.nitrogen_credit_lb_ac ?? legumeNCreditForCrop('soybean')` to the soil at soybean harvest. `src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation` reports the 30-50 lb soybean credit as embedded in the 148 MRTN and deliberately does not subtract it again.
- **Impact:** the next corn crop can receive both the banked 40 lb in the soil and the 40 lb already priced into the band - 40 lb of unneeded N per acre, or a misleading budget if the agent assumes the band is the total.
- **Fix:** either stop banking the credit at harvest (the band owns it) or subtract the banked amount in the recommendation with an explicit no-double-count flag.
- **Positive regression:** total plant-available N after soybean equals the MRTN target when the agent applies the band.
- **Negative regression:** corn after corn has no soybean credit in either path.

## N29-M8 - Harvest export report is not capped like the soil removal

- **Severity:** Medium
- **Status:** new
- **Evidence:** `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` removes `boundedExport` from soil but returns `exportedKgHa: exported` (uncapped) and derives `returned` from the uncapped value.
- **Impact:** the reported export can exceed the pool that was actually removed; observations and any downstream report can overstate nutrient removal.
- **Fix:** return `boundedExport` as the settled export (optionally also `potentialExportKgHa`) and derive `returnedKgHa` consistently.
- **Positive regression:** reported export equals the soil debit on a pool-limited harvest.
- **Negative regression:** an unconstrained harvest reports the same value as today.

## N29-M9 - Fall anhydrous gate is bypassable by omitting `form`

- **Severity:** Medium
- **Status:** new
- **Evidence:** `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck` defaults the form to `urea`; `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed` returns true for anything but `anhydrous`. There is one generic `fertilizer-n` product, so form is a caller label with no product or inventory authority.
- **Impact:** an agent can apply fall N on warm soil by not naming a form, while still receiving fall-application retention treatment (`applicationDay >= 274`).
- **Fix:** require an explicit form for fall `fertilizer-n` orders (or persist a form on the lot/product), so the default cannot dodge the gate; alternatively make the day/temperature gate apply to all fall N forms and reserve the form for retention math.
- **Positive regression:** fall N on 15 C soil is refused regardless of form.
- **Negative regression:** spring urea is unaffected.

## N29-M10 - Wet-spring retention and inhibitor credit are caller-supplied

- **Severity:** Medium
- **Status:** new
- **Evidence:** `src/farmbench/engine/nutrient-timing.ts#wetSpringRetentionFromHistory` and `#precipMmBeforeDay` have no production caller; the booking path passes caller `springPrecipMm` and `inhibitorUsed` (`src/farmbench/tools/registry-work-orders.ts:1797-1805`).
- **Impact:** omitting `springPrecipMm` yields the lowest-loss case (0.875, or 0.975 with a claimed inhibitor) instead of the observed-rain case; an inhibitor claim has no inventory or persisted record.
- **Fix:** derive spring precipitation from weather history and the inhibitor from a persisted product/option record; echo supplied values as `ignoredArgs`.
- **Positive regression:** 300 mm observed spring rain settles at 0.75.
- **Negative regression:** a dry spring settles at 0.875 and an inhibitor claim without a record cannot lift it.

---

## Low findings

| Id | Finding | Evidence | Fix | Regression |
| --- | --- | --- | --- | --- |
| N29-L2 | Required-argument alternative omits `rateLbPerAcre` although the handler reads it | `src/farmbench/tools/registry.ts:506-510`; `registry-work-orders.ts:1416-1421` | add `'rateLbPerAcre'` to the alternative | positive: `rateLbPerAcre`-only call validates; negative: empty call still fails |
| N29-L3 | Fallback schema table carries tool names with no registry entry (`get_fertilizer_plan`, `get_nutrient_rate_advice`) | `src/farmbench/tools/input-schema-fallbacks.json` vs `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | regenerate/prune, or assert every table key resolves | positive: every key resolves; negative: a stale key fails the check |
| N29-L4 | Recommendation starts from the band midpoint while `mrtnRateLbNPerAcre` publishes the point MRTN | `nutrient-recommendations.ts:641-664` | use `band.mrtnRateLbNPerAcre` as the base, or document the midpoint choice | positive: credited rate equals 148 at zero credits; negative: band point and base cannot disagree |
| N29-L5 | `adjustmentsApplied` omits the embedded soybean credit that `nitrogenCredits.residueOneTimeLbNPerAcre` includes | `src/farmbench/tools/registry/observe.ts:812-831` | include the embedded credit with an explicit `embedded_not_subtracted` label | positive: soybean shows the credit once; negative: corn-after-corn shows none |
| N29-L6 | `soil_test` can apply the nitrate credit synchronously and the Night settlement can apply it again | `field-work.ts:1268-1312`; `soil-test.ts#settleSoilTestNitrateCredits` | stamp `nitrateCreditSettlement` when the handler applies it, or always defer to Night | positive: one credit per test; negative: a pending result applies nothing |
| N29-L7 | Alfalfa is reported with the soybean evidence-status id | `nutrient-recommendations.ts:725-729` | add a dedicated alfalfa evidence id | positive: alfalfa reports its own basis; negative: corn-after-corn unchanged |
