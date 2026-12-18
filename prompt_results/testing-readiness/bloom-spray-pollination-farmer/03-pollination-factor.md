# 03 - Pollination factor

## Intent (docs)

- `lat.md/crops.md#Planting timing and weather losses`: live pollination settlement is
  `src/farmbench/engine/bees.ts#pollinationFactor`; the legacy sensitivity helper is
  advisory only.
- `lat.md/weather.md` (pollination references): `canonicalPollinationFactor` is the shared
  timing path for the flowering tick and harvest completion, called with the same effective
  hive count and field weather.
- `lat.md/livestock.md#Apiary`: `pollinationFactor` converts effective hives into crop
  benefit; `effectiveHives`, `requiredHivesPerAcre` encode placement limits.

## Source truth

`src/farmbench/engine/bees.ts#pollinationFactor` (lines 688-713) is purely numeric:

- returns 1 when the crop has no pollination sensitivity or no hive requirement;
- `coverage = min(1, effectiveHives / (acres * requiredHivesPerAcre))`;
- `factor = 1 + 0.15 * sensitivity * (2 * coverage * forage - 1)`, clamped to
  `[1 - 0.15*sensitivity, 1 + 0.15*sensitivity]`.

The hive count is real colony truth:

- `effectiveHives` (lines 781-795) sums only colonies with `population > 0`, weighted by
  `healthPct/100 * placementFactor`.
- `rentedHivesForField` (lines 803-829) adds colonies reserved by an accepted contract only
  when the colony exists with positive population and its persisted seam names the field.
- The flowering tick (`src/farmbench/engine/agronomy.ts` lines 1291, 1393-1411) uses
  `effectiveHives(state.apiary, rentedColonyIds) + rentedHivesForField(...)`, so a rented
  colony is not double-counted.
- Harvest (`src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor`,
  lines 217-249) uses the same composition through `canonicalPollinationFactor`.

There is no contract flag in the factor: a contract alone contributes nothing unless a live
colony is reserved and seamed to the field.

## Runtime probe

`pollinationFactor` for pumpkin (strong sensitivity, 1 hive/acre) over 10 acres:

| effectiveHives | factor |
| --- | --- |
| 0 | 0.85 |
| 2.5 | 0.925 |
| 10 | 1.15 |

The function responds monotonically to real hive count and returns the documented floor at
zero hives rather than a free full credit.

## Assessment

Pass. Contract presence cannot substitute for colonies, and the flowering and harvest gates
share one path. `pollinationSensitivityForEffect` is explicitly advisory in its docblock and
is not applied as a second multiplier.
