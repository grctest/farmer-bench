# Stage 8 — Beneficial and wildlife interaction

**Stage verdict: Partially functional — both factors are wired into the live pressure path, but no beneficial can target sclerotinia.** This is an honest gap rather than a defect in the prompt's narrow scope (the prompt only requires the documented helper's advisory classification to be correct).
Evidence: source-verified.

## Beneficials

- Live helper: `cropRelevantBeneficialSuppression` (`src/farmbench/engine/beneficials.ts:464-486`) is called by `agronomy#fieldPestSuppression` (`agronomy.ts:870-888`), which feeds `fieldPestQuality` for both the whole-field path (`agronomy.ts:1750`) and the zoned path (`agronomy.ts:2264`). It picks the strongest active release among pest ids relevant to the crop and returns 1 when none exist. `beneficialSuppression` (`beneficials.ts:489-516`) floors the result at `MIN_SUPPRESSION = 0.4`.
- `cropRelevantPestIds('dry_bean')` is derived from `PEST_PROFILES` and returns `dry_bean_sclerotinia` (plus any provisionals).
- `BENEFICIAL_PROFILES` contains only insect-targeting releases (`soybean_aphid`, `corn_rootworm`, `spider_mite`); none targets `dry_bean_sclerotinia`. `beneficialTargetsCrop` therefore returns false on dry bean and `release_beneficials` refuses with `INCOMPATIBLE_BENEFICIAL` before charging. The observation/advice correctly does not claim a disease biocontrol.
- `beneficialFieldFactor` (`beneficials.ts:412`) is read only by `scout_field` (`field-work.ts:799`) as an advisory readout. It is not used in settlement, so it is correctly advisory — but `lat.md/precision-agronomy.md` says it "scales pest damage in `fieldPestQuality`". That is documentation drift, recorded as SCL-09.

## Wildlife

- `wildlifeFieldFactor` (`src/farmbench/engine/wildlife.ts:595+`) returns exactly 1 when the optional field seam is absent; otherwise it applies a damage factor reduced by `wildlifeDamageRemainingForSpecies`. It is passed into `fieldPestQuality` (`agronomy.ts:1777`, zoned `2275`) and is independent of the sclerotinia equation. `economicThresholdPressure` sets the vertebrate-pressure floor.
- Wildlife observations and controls are an opt-in seam; none of this changes the sclerotinia pressure formula.

## Evidence matrix

| Gate | Claim | Source symbol | Class | Result |
|---|---|---|---|---|
| Live suppression consumed | `fieldPestQuality` calls `fieldPestSuppression` | `agronomy.ts:870`, `1750`, `2264` | source-verified | pass |
| Bounded | suppression floor `MIN_SUPPRESSION` | `beneficials.ts:489-516` | source-verified | pass |
| Disease biocontrol | a release can target `dry_bean_sclerotinia` | `BENEFICIAL_PROFILES` (no disease target) | source-verified | no such release |
| Advisory classification | `beneficialFieldFactor` not settlement | `field-work.ts:799` only | source-verified | pass |
| Wildlife multipled into pressure | `wildlifeFieldFactor` -> `fieldPestQuality` | `agronomy.ts:1777`, `2275` | source-verified | pass |
| Doc accuracy | `lat.md` `beneficialFieldFactor` claim | `lat.md/precision-agronomy.md` | source-verified | **fail (SCL-09)** |
