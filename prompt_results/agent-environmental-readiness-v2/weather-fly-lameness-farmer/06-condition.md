# Stage 6 — Condition

Body-condition drift driven by unmanaged fly and lameness pressure.

## What works

- `bodyConditionScore` ([[src/farmbench/engine/livestock-depth.ts#bodyConditionScore]]) maps live/target weight ratios to a 1..5 score, and `bcsTrend` reports direction with a dead band. Both are used in the live tick and published through `get_herd_status`.
- Helpless herds differ from managed ones: husbandry penalties reduce health and condition, `conditionDrift` turns water/feed shortfall and disease into condition loss, and `dailyMortality` consumes condition.

## What is broken or missing

- Because barn hygiene does not reach lameness/fly pressure, a herd that pays for hygiene sees no condition benefit from it; the only condition levers are footbath and shear stamps.
- The condition history is capped at 14 entries ([[src/farmbench/engine/livestock-depth.ts#nextBcsHistory]]), so a slow seasonal decline can be missed by the trend fit if it spans a longer window.

## How to fix

Route hygiene into the pressure score so condition responds, and consider a longer/seasonal BCS trend window. See F-M1.
