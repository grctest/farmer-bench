# Stage 2 - Class yield ceiling on the crop plan

## What works (source-verified)

- The whole-field harvest path applies the class multiplier:
  `src/farmbench/engine/crop-completion.ts` line 808,
  `const soilClassMultiplier = soilClassYieldMultiplier(field.soilClass)`, folded
  into settlement. `lat.md/enterprise-economics.md#Varieties and soil grading`
  documents the class table as a fixed per-class ceiling separate from pH
  sufficiency, so liming cannot lift it.

## Gaps for an agent

- **Zoned harvest bypasses it.** `src/farmbench/engine/crop-zones.ts` passes
  `soilClassMultiplier: 1` at the zone harvest settlement (lines 498 and 541),
  even though each zone row carries `soilClass: zone.soilClass ?? field.soilClass`
  (lines 1625/1637). Every opening field is zoned
  (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`), so on
  the default farm the ceiling is effectively never applied (High).
- The class multiplier is applied at one site while
  `soilGradingQualityFactor` at `crop-completion-harvest.ts` line 918 passes
  `soilClass: undefined`; two sites for one ceiling is exactly how the zoned
  path drifted (Low).
- No observation projects the *settled* class multiplier on a zoned field, so
  the agent cannot see the inconsistency.

## Fix

Pass `soilClassYieldMultiplier(zone.soilClass ?? field.soilClass)` in
`harvestZone` instead of the literal 1, and add a test pinning zoned and
whole-field settlement equal for a single-zone field.
