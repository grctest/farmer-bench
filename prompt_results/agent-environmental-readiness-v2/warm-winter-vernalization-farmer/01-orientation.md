# Stage 1 — Orientation

Question: does `get_field_status` expose accumulated chilling hours, the crop requirement and the satisfied flag before the agent commits to a winter crop?

## What works

- **source-verified** `get_field_status` projects the stand's `vernalizationHours`, the required hours and a satisfied flag through `observe-views` (the `vernalizationSatisfied` helper is documented as "published in field status"). The stand record persists `vernalizationHours`.
- **source-verified** `chillingHoursSincePlanting` (`src/farmbench/engine/agronomy.ts:1115`) is the accrual math, and `WINTER_WHEAT_CHILLING_HOURS` re-exports `VERNALIZATION_REQUIRED_CHILLING_HOURS` from `phenology`.
- **source-verified** the planting tool checks the crop's window and soil temperature, so a winter crop is a deliberate choice.

## Gaps

- The requirement is one constant for winter wheat; the readout does not say whether a different vernalizing crop (if one exists) has a different requirement.
- There is no "projected satisfied day" from the forecast, so the agent cannot see whether the rest of winter will close the gap.

## Fix

- `src/farmbench/engine/observe-views.ts`: publish `vernalizationPct` and a forecast-based `projectedSatisfiedDay` (using the 7-day forecast plus the warm-night share).
