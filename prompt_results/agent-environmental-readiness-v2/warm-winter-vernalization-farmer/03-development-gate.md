# Stage 3 — Development gate

Question: do `vernalizationProgress` and `vernalizationSatisfied` actually block jointing and heading rather than only annotating the stand?

## What works

- **source-verified** `stageForStandGdd(stand, gdd, target, required)` (`phenology.ts:650`) clamps a candidate `flowering`, `grain_fill` or `mature` back to `vegetative` when the stand is vernalization-included and unsatisfied. Jointing and heading are therefore blocked, not merely annotated.
- **source-verified** `effectiveGddForDay` (`phenology.ts:1147`) multiplies thermal GDD by the vernalization fraction, so an unsatisfied stand accumulates development only partially even inside the vegetative stage.
- **source-verified** `vernalizationProgress` is `clamp(chilling / required, 0, 1)` and `vernalizationSatisfied` is `progress >= 1`, with input validation.

## Gaps

- The gate uses a hard threshold (1.0); there is no gradual release around the requirement, so a stand at 99% behaves exactly like one at 0% for stage clamping (though GDD scaling is gradual).
- The required hours default is also used for any crop with `vernalizationIncluded`, so a crop cannot declare its own requirement.

## Fix

- Read the requirement from the crop catalog's vernalization entry (with the constant as fallback) and consider a partial-release curve above e.g. 0.9.
