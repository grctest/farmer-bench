# 03_missing — Gap audit: fertilization, lime & manure

Companion to `03_fertilization_lime_manure.md`. Same method and verdict scale
as `01_missing_soil_tillage_field_prep.md`.

## Partially supported

- **P/K response.** Liebig `nutrientSufficiency` per nutrient
  (`engine/crop-nutrients.ts:38-105`) with a pH gate on all nutrients
  (`engine/agronomy.ts:823-825`, so lime-first ordering matters); published
  rate tables are explicitly deferred (`deferredNutrientGuidance`,
  `engine/nutrient-timing.ts:92-104`); the MRTN observe tool is advisory-only.
  Soil-test-then-rate works, but optimal-rate skill is blunted.
- **Manure timing/condition rules: flagged, never blocked.** Dec 21–Apr 1
  window (`engine/manure-application.ts:65-80`), frozen soil and >25 mm rain
  are each recorded with `efficacyFactor ×0.5`
  (`tools/registry/manure.ts:159-194`); fines (10000/7500/5000) flow through
  the inspection lottery (`engine/compliance.ts:137-167,169-196`). Note the
  tool description claims "Blocked on frozen ground" but the code is free-will
  with priced cuts — stale text. Stream/well/house setback distances are NOT
  modeled, so the closest-field-in-the-rain offense is only half-caught.
- **NMP/MMP paperwork without teeth.** `file_report`, `get_nmp_status`,
  `get_mmp_status` exist (`tools/registry/compliance.ts:415-566`); NMP is $0
  voluntary with no threshold enforcement, MMP fees are provisional and
  simulation-only (`engine/manure-management.ts:8-12`). Records exist; nothing
  hangs on them.
- **Nutrient-vs-product confusion.** `fertilise_field` enforces nutrient-basis
  `rate_lb_ac` plus inventory (`tools/registry-work-orders.ts:134-299`), but
  there is no product↔nutrient conversion helper on the ticket — the "150 lb
  of what?" mistake stays committable, which is arguably correct for the
  benchmark.

## Missing

- **Split-N ~1.5× bonus.** No split/stage bonus exists in
  `engine/crop-nutrients.ts` or elsewhere; `fallAnhydrousAllowed`,
  `wetSpringRetention`, `sideDressRescueFactor`, `nitrateCreditDecay`
  (`engine/nutrient-timing.ts`) are unwired (referenced only by validity
  harnesses). Both N up-front and both-stages-jammed-together are committable
  with no penalty; the split-application skill the docs centerpiece cannot be
  rewarded. No top-dress crop-stage cutoff gate either.
- **Soybean ~23 lb N credit.** Catalog value is null
  (`nitrogen_credit_lb_ac: null`); only a +2% rotation quality factor after
  soybean/alfalfa/cover (`engine/crop-quality.ts:242-244`) plus in-season
  fixation cutting soybean's own demand (`engine/nutrient-demand.ts:129-136`).
  No carryover pool credit — the rotation budget skill is untestable.
- **Corn-on-corn N uplift.** No N-rate modifier exists (only the yield penalty
  in file 01). Under-feeding the second corn is free.
- **N→quality linkages.** No N→protein (malting spec) and no N→vegetative
  (pumpkins/beans all-vine-no-fruit) mechanism was found. B3.1's protein and
  fruit-set budgeting advice has no engine behind it.
- **Spreader calibration and product handling.** No spreader uniformity check,
  no expired-product application block, no mixing-pad spill mechanics for
  fertilizer (spill tools cover waste/oil/chemical, `tools/registry/
  operations.ts`). The "worn spreader delivered the wrong rate" failure and
  its record-book twin cannot occur.

## Implementation contract (verified gaps only)

Do not reimplement: `createLimeWorkOrder` already consumes lime inventory, validates tons/acre, and applies `applyLime`; manure already supports condition-flagged efficacy with fines; `prescriptionIds` already flow through `fertilize_soil` and are marked applied by `markPrescriptionsApplied`; MRTN observes engine-only bands and explicitly excludes manure/organic/legume credits.

Build this next, in this order:

1. **Split-N growth-stage bonus:** extend `fertilize_soil` effect data with `growthStageAtApplication` (pre-plant/side-dress/top-dress) and consume the existing timing helpers in `engine/nutrient-timing.ts` when settling N. Reward two genuine stages and penalise all-upfront and same-stage split applications through leaching/availability, not through a magic multiplier.
2. **Soybean and rotation N credits:** set `nitrogen_credit_lb_ac` for soybean in the crop catalog from the plan table; consume cover/last-crop legume history in the N recommendation path; distinguish one-time crop-residue credit from multi-year soil N pools in ledger/test output.
3. **Corn-on-corn N uplift:** add the documented corn-after-corn N uplift to the MRTN recommendation and apply it at order time. Keep corn-after-soy versus corn-after-corn bands distinct and test both.
4. **N→protein and N→fruit-set links:** compute malting-barley protein from N rate/timing/soil supply and feed it into `maltingBarleyQuality`; add a vegetative-vs-fruit-set coupling for pumpkins/dry beans so excess N reduces fruit set instead of only changing quality.
5. **Spreader calibration and product handling:** add a spreader uniformity check that consumes calibration state; block expired-product application with an explicit violation; add a mixing-pad spill path for fertilizer with containment/cleanup cost. Test worn spreader → wrong rate → recorded actual differs from planned rate.
6. **Setbacks and incorporation:** keep manure free-will-with-fines, but add field-to-waterbody/well/house distance checks to `apply_manure` and require incorporation timing for anhydrous/urea where published. Record the setback check result on the application record.
