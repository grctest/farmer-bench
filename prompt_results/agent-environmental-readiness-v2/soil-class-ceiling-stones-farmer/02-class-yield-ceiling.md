# Stage 2 - Class yield ceiling on the crop plan

Goal: the class cap applies to real settled yields, not documentation only.

Status: **works on the whole-field path; bypassed on the zoned path (High).**

## What works

- Whole-field planting folds the class multiplier into `yieldPotential`
  (`src/farmbench/engine/crop-completion.ts:808`, `:1037`), and the stand persists
  `soilClassMultiplier` (`:1129`) with `soilCeiling` (`ceilingMult`) stamped on the field
  (`:1226`). `yieldPotential` multiplies it into the per-acre potential
  (`src/farmbench/engine/yield.ts:9`-`20`).
- The class ceiling is applied once, not twice: the harvest-side
  `soilGradingQualityFactor` is called with `soilClass: undefined`
  (`crop-completion-harvest.ts:700`), so the class does not re-enter settlement at harvest.
- The cap is visible to the agent as `soilClassMultiplier`/`soilCeiling` and in the soil
  report, and the invariant bounds `stand.soilClassMultiplier` to a finite non-negative value
  (`src/farmbench/engine/state/invariants.ts:999`-`1000`).

## What is broken

- **Zoned planting hardcodes the ceiling to 1.** `plantZone` calls `yieldPotential` with
  `soilClassMultiplier: 1` and creates the stand with `soilClassMultiplier: 1`
  (`src/farmbench/engine/crop-zones.ts:502`, `:516`, `:559`). No later zone-commit path
  re-applies the class (`crop-zone-commit.ts`, `scheduler/zone-commit.ts` do not read
  `soilClass`). Because every opening field carries zones and `plant_field` accepts
  `zoneId`/`zones[]`, an agent can plant each zone and erase the entire class ceiling - the
  exact outcome the persona says management cannot achieve. See SOC-01.

## Fix

Thread `field.soilClass` into `plantZone` (input or a new `soilClass` parameter) and pass
`soilClassYieldMultiplier(soilClass)` to both `yieldPotential` and `createCropStand` at
`crop-zones.ts:502`-`559`, the same value the whole-field path uses. Keep `zoneFactor` as the
zone-specific multiplier on top.

Positive regression: a zone-planted stand on class C carries 0.72, matching a whole-field
stand on the same field.

Negative regression: zone yield potential ordering (`yieldPotentialPct`) and all existing
zone hashes for class-neutral fields are unchanged.
