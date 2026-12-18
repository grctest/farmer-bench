# Flower postharvest

Docs basis: `lat.md/flowers.md#Quality, storage, and postharvest`.
Source: `src/farmbench/engine/flower-quality.ts`,
`src/farmbench/engine/flower-contract.ts`,
`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`.
Runtime: `/tmp/opencode/probe-spoil.ts`.

## Harvest grade is stamped from state

`flower-quality.ts#flowerHarvestGrade` starts from persisted stand quality (0..1 x 100) and
subtracts infection, hail, frost, water stress, 4 points per delayed day and the
flowering-heat band, then maps to the ordered ladder
`FLOWER_GRADES = ['florist_a','florist_b','florist_c','cull']` at 88 / 72 / 50.

Runtime (cut_flowers, cumulative quality):

| Quality | Grade |
|---|---|
| 0.95 | florist_a |
| 0.75 | florist_b |
| 0.5 | florist_c |
| 0.2 | cull |
| 0.95 with 8 delayed days | florist_c |

`evaluateFlowerQuality` builds the immutable snapshot (grade, turgor, stem length, bloom
count, damage, initial/remaining vase life). It throws `TypeError` for a non-flower crop id.

## Warm-hold decay is monotone

`flower-quality.ts#advanceFlowerQuality` decays remaining vase life, raises damage and only
moves the grade down (`index = max(index, ...)`; cull at zero vase life or 75% damage).
Temperature and humidity penalties are bounded; no-cooler defaults are 24 C / 55% RH
(`NO_COOLER_TEMPERATURE_C`), a cooler defaults to 12 C / 70% when not recorded.

Runtime: three days in a warm room left 0 vase days versus 5 in a 4 C / 90% cooler; zero
days returns the same object; negative days raise `RangeError`.

## Storage path

`crop-quality.ts#advanceStoredCropQuality` routes ornamental lots through
`advanceFlowerQuality` using the linked cooler's condition and setpoints (or the lot's own
holding temp/humidity when no structure is linked), applies a grade-index-derived value loss
capped at 5% per night, and scales the bunch quantity and value by the keep factor. It
stamps `lastFlowerDecayOrdinal` so a repeated Night cannot decay the same bunch twice.

Runtime on a warm-held bunch lot (30 C / 40% RH): vase life fell, the grade index never
decreased across two nights, and value never increased.
