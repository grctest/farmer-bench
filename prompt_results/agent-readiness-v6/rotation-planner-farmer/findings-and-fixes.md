# Findings and fixes — rotation planner (89)

Ranked Critical → High → Medium → Low. No Critical. Claims source-verified
(SV) unless labelled. Fixes are proposals; nothing was modified.

## R-01 (High; prompt R-01, still open as narrowed) — Rotation acceptance refuses nothing by default; zone planting has no gate at all

**Evidence (SV).** `rotationAcceptance` returns `accepted:true` unless
`policy==='strict'` (`field-history.ts:182-198`). Whole-field planting refuses
only on caller-opted strict (`registry-work-order-planting.ts:1285-1312` via
`strictPolicyFromInput`, `registry-work-orders.ts:125-141`). Zone planting
(`crop-zones.ts#plantZone:453-556`) never calls acceptance;
`rotationPenaltyForZone:1222-1241` has no live planting caller. Lat documents
advisory intent (`land-water.md:55`), so this is a product-intent gap vs the
persona's "every field acceptable every year" claim — advertised capability
dead by default.

**Exact fix.** In `src/farmbench/tools/registry-work-order-planting.ts` make
strict the default: replace `rotationPolicy === 'strict'` gate with
"refuse when `verdict.reasons.length > 0` unless caller passes explicit
`rotationOverride === true` (echoed in `ignoredArgs`/data)"; add the identical
`rotationAcceptance({history: zone.priorCropHistory, ..., policy:'strict'})`
gate in the zone planting caller (`crop-zone-commit.ts` plant path, before
`plantZone`), returning `ROTATION_REJECTED` with `enablingTool:'plant_field'`;
publish the same verdict (`accepted/reasons/penaltyFactor`) in
`get_field_status` rows so the gate is discoverable pre-plant.

**Proposed regressions (seed 1, not run).**
- Positive: potato after soybean (interval satisfied, no reasons) → planting
  queued OK on both field and zone paths.
- Negative: potato directly after potato (interval 3, yearsSince 0) →
  `ROTATION_REJECTED`, state unchanged, on field **and** zone paths; with
  `rotationOverride:true` it proceeds and is labelled as override.

## R-02 (High; prompt R-02, narrowed) — Zone harvest drops the continuous-corn ceiling

**Evidence (SV).** Whole-field: `harvestedYield(..., {fieldHistory, cropId})`
applies `continuousCornFactorForHistory` (yr2 0.95, yr3 0.90, yr4+ 0.85;
`crop-completion-harvest.ts:597-602`, `yield.ts:341-355`). Zone:
`harvestZone` yield = `bioYield × efficiency × (1−combineLoss) − spoilage`
(`crop-zones.ts:1059-1069`), no ceiling call (grep: `harvestedYield` has one
caller, the whole-field completion). Zoned continuous corn overstates lot
quantity by 5–15%.

**Exact fix.** In `src/farmbench/engine/crop-zones.ts#harvestZone`, multiply
the computed `yieldPerAcre` by
`continuousCornFactorForHistory(zone.priorCropHistory, stand.cropId)`
(import from `./yield.ts`), and stamp the factor in the lot `harvestReport`.

**Proposed regressions.**
- Positive: 3rd-year corn zone → harvested qty = bio×eff×0.90 (10% below
  unceilinged); soybean zone unchanged (factor 1).
- Negative: 1st-year corn after soybean → factor exactly 1, lot unchanged
  vs current behaviour.

## R-03 (Medium) — `record_crop_plan` handler drops `amend`; plan ids collide on re-amendment

**Evidence (SV).** Handler omits `amend` (`field-work.ts:1692-1706`) unlike
`record_farm_plan` (`farm-plan.ts:46`); engine guard unreachable
(`crop-plan.ts:332-334`); repeat filings supersede implicitly (`:335-357`);
id from `plans.length+1` with prior removed reuses the superseded id on the
next amendment (`:348`). Missing numerics also default to 0 in the handler
(`num()`), filing zero-budget plans silently.

**Exact fix.** In `src/farmbench/tools/registry/field-work.ts#record_crop_plan`
invoke: forward `amend: input['amend'] === true` and return
`VALIDATION_ERROR` when any required numeric key is absent/non-number. In
`engine/crop-plan.ts#recordCropPlan`: require `amend` for repeats
(`prior !== undefined && plan.amend !== true ⇒ PRECONDITION_FAILED`, mirroring
`farm-plan.ts:116-118`) and mint ids from a monotonic suffix
(`max(existing numeric suffixes, prior suffix) + 1` over retained **and**
prior plan).

**Proposed regressions.**
- Positive: file plan, then `amend:true` → revision 1, `supersedes` = first
  id, new id ≠ superseded id; `get_field_budget` returns revision 1.
- Negative: `amend:true` with no prior → `PRECONDITION_FAILED`; repeat
  without `amend` → `PRECONDITION_FAILED`; missing `plannedAcres` →
  `VALIDATION_ERROR` (no zero plan filed).

## R-04 (Medium) — `rotationDiversityIndex` is dead as a mechanic (proxy only)

**Evidence (SV).** Sole caller is `rotationDiversityAdvisory`
(`field-history.ts:223-235`); grep over `src/**` finds zero callers of the
advisory. Daily quality/yield/scoring never read the index; the only external
reference is a lens label calling it a proxy
(`lifecycle-drivers-environmental.ts:1746`). Diversity currently matters only
via repetition penalties (Stage 5).

**Exact fix.** Either (a) wire it: in `crop-quality.ts#refinedRotationQualityFactor`
add a bounded diversity term `× (0.97 + 0.03 × rotationDiversityIndex(history))`
for ≥2-season histories (empty ⇒ 1, no change), or (b) if readout-only is
intended, publish `rotationDiversityAdvisory` in `get_field_status` and delete
the lens's implication that it prices yield. This audit recommends (a) with
the published clamp retained (0.72–1.05).

**Proposed regressions.**
- Positive (after a): corn/soy/wheat/oats history scores higher
  `managementQuality` than corn×4 at equal pathogen/weed pressure.
- Negative: empty history → factor neutral (index `undefined`, no bonus, no
  fabricated 1).

## R-05 (Medium; residual of prompt R-05) — Zoned fields pay consecutive-crop penalty twice; surfaces disagree

**Evidence (SV).** Agronomy multiplies refined × zoned
(`agronomy.ts:1984-1992`). Refined charges consecutive (−3% −3%/extra year,
floor 0.86) and same-crop≥3 (×0.98) (`crop-quality.ts:648-657`); zoned
acceptance factor charges interval shortfall (≤0.12) + consecutive (0.04/yr
≤0.15) (`field-history.ts:174-188`). Spatial grid path charges refined only
(`spatial/grid-tick.ts:670`). Prompt R-05's "zoned factor live" half is
closed; the composition half is this residual.

**Exact fix.** Add `includeConsecutive?: boolean` to
`crop-quality.ts#refinedRotationQualityFactor` (default true); in
`agronomy.ts` management-quality composition, when `(field.zones??[]).length>0`
pass `{includeConsecutive:false}` so the acre-weighted zoned factor is the
single consecutive/interval charge (pathogen/weed/root/legume terms remain in
refined). Document the single-charge rule at the call site.

**Proposed regressions.**
- Positive: zoned corn-corn-corn field quality equals refined-without-
  consecutive × zoned factor (single count) within rounding.
- Negative: zone-less corn-corn-corn field quality unchanged (refined incl.
  consecutive, zoned = 1).

## R-06 (Low) — `plantingRotationQuality` / `withPlantingHistoryQuality` / `initialQuality` are caller-less

**Evidence (SV).** Grep over `src/**`: definitions at
`field-history.ts:644,669,631-637` only; `initialQuality` is written at `:680`
and read nowhere in engine (Live planting quality comes from the agronomy
daily path instead).

**Exact fix.** Delete `plantingRotationQuality`, `withPlantingHistoryQuality`,
and `PlantingQualityField.initialQuality` from `engine/field-history.ts`, or
wire `initialQuality` into `createPlantingWorkOrder` stand creation and read
it in agronomy. Recommend deletion (single live path, Stage 5).

**Proposed regressions.**
- Positive: `tsc` + existing agronomy tests still pass after deletion
  (operator-run; not run here).
- Negative: grep for `plantingRotationQuality`/`initialQuality` in `src/`
  returns zero hits.

## Economic verdict (separate)

Not verifiable source-only. Penalty arithmetic is bounded and directional
(refined clamp 0.72–1.05; ceiling −5/−10/−15%; acceptance floor 0.7), but
R-01/R-02/R-05 make the realized tight-rotation cost path-dependent, and no
paired diverse-vs-tight run was executed. Generic reference losses
(committed-artifact) do not settle this persona.
