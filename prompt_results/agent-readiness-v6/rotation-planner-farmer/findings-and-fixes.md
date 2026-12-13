# Findings and fixes

All findings are **source-verified** against current
`/workspace/farmer-bench/src/farmbench` (2026-12-13). No runtime probe was
authorized.

## RP-01 (High) - rotation acceptance never refuses by default

- **Evidence.** `rotationAcceptance` returns `accepted: true` unless
  `policy === 'strict'` (`engine/field-history.ts:149-215`); `plant_field`
  passes strict only when `rotationPolicy: strict`
  (`tools/registry-work-order-planting.ts:1454-1475`). Prior R-01 remains open.
- **Fix.** Apply `penaltyFactor` to the planted standard's initial quality by
  default (revive RP-03), or default `rotationPolicy` to strict with an
  explicit advisory override.
- **Positive regression.** A corn-after-corn planting inside the interval gets
  a lower initial quality or `ROTATION_REJECTED`.
- **Negative regression.** A well-rotated field keeps factor 1.

## RP-02 (High) - diversity index has no live consumer

- **Evidence.** `rotationDiversityIndex`/`rotationDiversityAdvisory`
  (`field-history.ts:218-251`) are referenced nowhere but themselves and one
  lens label (`runner/lifecycle-drivers-environmental.ts:1746`).
- **Impact.** The persona's core objective changes nothing.
- **Fix.** Feed diversity into `rotationAcceptance` or
  `refinedRotationQualityFactor` with a published calibration, or add a
  diversity bucket to `environmentalQualityBreakdown`.
- **Positive regression.** A 4-crop rotation scores better than monoculture at equal interval compliance.
- **Negative regression.** A no-history field is neutral.

## RP-03 (Medium) - planting-time rotation quality is dead

- **Evidence.** `plantingRotationQuality` is called only by
  `withPlantingHistoryQuality` (`field-history.ts:660-701`), which has no caller.
- **Fix.** Call `withPlantingHistoryQuality` from the planting completion path
  (`engine/crop-operations.ts` / `crop-completion.ts`).
- **Positive regression.** A planting after a tight rotation carries a lower `initialQuality`.
- **Negative regression.** A first planting on new ground keeps 1.

## RP-04 (Medium) - rotationPenaltyForZone has no caller

- **Evidence.** `crop-zones.ts:1524`; no reference outside its definition.
- **Fix.** Use it in zone-scoped planting or delete it and document that
  `zonedRotationPenaltyFactor` is the only zone authority.
- **Positive regression.** A zone with tight history gets a zone-specific penalty.
- **Negative regression.** A zone-less field returns 1.

## RP-05 (Medium) - latest crop plan ignores the year

- **Evidence.** `latestCropPlan` filters by field only and compares revisions
  (`crop-plan.ts:373-387`); `get_field_budget` uses it (`field-work.ts:1919`).
- **Fix.** Filter to `plan.yearIndex === state.clock.yearIndex` first.
- **Positive regression.** This year's revision-0 plan is returned over last year's revision-2.
- **Negative regression.** With only one plan the result is unchanged.

## RP-06 (Low) - crop-plan ids rely on length + year

- **Evidence.** `CROPPLAN-${year}-${plans.length + 1}` (`crop-plan.ts:348`).
- **Fix.** Use a persisted high-water sequence.

## RP-07 (Low) - diversity is field-only

- **Evidence.** `rotationDiversityIndex` takes a single history array; zone series are never passed.
- **Fix.** Compute zone advisories or document the field-only scope.

## RP-08 (Medium) - rotation multipliers can double-charge zoned fields

- **Evidence.** `refinedRotationQualityFactor(fieldHistory)` (merged zone series) and `zonedRotationPenaltyFactor` multiply the same `managementQuality` (`agronomy.ts:1992-2008`; `field-history.ts:609-644`).
- **Fix.** Derive the refined factor from a zone-neutral series, or document and test the intended composition.
- **Positive regression.** A zoned tight rotation's total quality factor equals the published single penalty.
- **Negative regression.** A zone-less field is unchanged.

## RP-09 (Low) - root-crop intervals are advisory only

- **Evidence.** `rotationAcceptance` reasons (`field-history.ts:180-205`); no refusal outside strict.
- **Fix.** Fold into RP-01.

## RP-10 (Low) - plan never compared to actual planted crop

- **Evidence.** `cropPlanLedgerVariance` compares money only (`crop-plan.ts:248-288`).
- **Fix.** Add a planted-vs-planned crop/acres variance row.

## RP-11 (Medium, economic) - rotation discipline is not effective by default

- **Evidence.** RP-01 and RP-02; no run.
- **Impact.** Profitability from rotation planning is not established.

## Re-audit guard status

- **R-01:** still open (RP-01).
- **R-02:** resolved at current source - both `harvestedYield` calls pass the
  rotation context (`crop-completion-harvest.ts:604-609`;
  `observe-views.ts:2611-2616`). Not re-reported.
- **R-05:** partially closed - `zonedRotationPenaltyFactor` has a live caller
  at `agronomy.ts:1996`; `rotationPenaltyForZone` and
  `plantingRotationQuality` remain advisory-only/dead (RP-04, RP-03).
