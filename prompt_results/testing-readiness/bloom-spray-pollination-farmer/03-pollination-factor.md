# Pollination factor

## Scope

`pollinationFactor` must come from real colonies present at bloom, not a
contract flag, and must reach the realized yield. Sources:
`lat.md/crops.md#Planting timing and weather losses`,
`src/farmbench/engine/bees.ts#pollinationFactor`,
`src/farmbench/engine/pollination-crops.ts`,
`src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`.

## What the docs say

- `pollinationFactor` converts effective hives into a bounded yield multiplier
  `1 + 0.15 × sensitivity × (2 × coverage × forage − 1)` bounded by
  `±0.15 × sensitivity` (`src/farmbench/engine/bees.ts:747`).
- `requiredHivesPerAcre` and `pollinationSensitivity` come from the shared table
  `CROP_POLLINATION` (`src/farmbench/engine/pollination-crops.ts`); pumpkin is
  `[1 hives/acre, 1]`.
- Both the flowering tick and harvest completion call
  `canonicalPollinationFactor`; at harvest it multiplies
  `settledValueFactor` (`src/farmbench/engine/crop-completion-harvest.ts:1408`,
  `:1462`).
- `activePollinationContractColonyIds` / `rentedHivesForField` only count live
  (`population > 0`) colonies; a contract without live colonies contributes no
  hives.

## Runtime probe (seed `1`)

Pumpkin stand, 100 acres, full forage weather (`forageWeather = 1`):

| Effective hives | `pollinationFactor` |
|---|---|
| 0 | `0.85` |
| 1 | `0.853` |
| 100 | `1.15` |
| 200 | `1.15` |

- `sensitivity = 1`, `requiredHivesPerAcre = 1`.
- No hives gives the documented floor `1 − 0.15 × 1 = 0.85`; 100 hives (full
  coverage) gives the ceiling `1.15`.
- Contract-only colony reservation without a live colony contributes 0
  (`rentedHivesForField` requires `population > 0` and a field seam).

## Verdict

**Pass.** The multiplier depends only on live, placed colonies and weather, not
on a "contract accepted" flag, and it reaches harvest settlement.
