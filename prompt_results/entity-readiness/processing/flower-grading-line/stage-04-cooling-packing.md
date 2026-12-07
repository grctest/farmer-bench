# Stage 4 - Cooling and packing quality preservation

Cooling and packing are not stages of the flower grading line. The flower cooler exists as a structure and influences stored-flower decay only through its condition; the packaged shelf-life bonus applies to value-added processing batches, not postharvest graded lots.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Cooler capital authority | `FLOWER_COOLER_CAPITAL_CENTS = 400_000` | `src/farmbench/engine/infrastructure-assets.ts:344` | Pass |
| Cooler spoilage | `flowerCoolerSpoilageFactor` (condition only) | `infrastructure-assets.ts:1159-1163` | Partial |
| Cooler in storage decay | `advanceStoredCropQuality` | `src/farmbench/engine/crop-quality.ts:1275-1300` | Pass (not line-bound) |
| Packaged bonus | `PACKAGED_SHELF_LIFE_BONUS_DAYS` | `src/farmbench/engine/value-added-processing.ts:296,800` | Not on flower grading |
| Grade preservation step | none | `postharvest.ts:433-666` | Fail |

## Trace

- `FLOWER_COOLER_CAPITAL_CENTS` is the single capital authority (`infrastructure-assets.ts:344`).
- `flowerCoolerSpoilageFactor` returns 1 or 1.25 purely from structure condition, not temperature (`infrastructure-assets.ts:1159-1163`).
- `advanceStoredCropQuality` passes holding temperature/RH and the cooler spoilage factor into flower decay (`crop-quality.ts:1275-1300`).
- The `packaged` flag and its 7-day bonus live only on `processValueAddedBatch` (`value-added-processing.ts:750-805`).

## Findings

- **FG-C (High):** the grading line has no cool or pack step; a warm or skipped cool does not degrade the graded lot through the line, and packing does not preserve grade on the graded lot.

## Verdict

Not functional as a line stage (cooling/packing are separate, unbound systems).
