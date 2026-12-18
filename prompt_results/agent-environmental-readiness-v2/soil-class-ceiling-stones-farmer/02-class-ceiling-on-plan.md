# Stage 2 - Class yield ceiling on the crop plan

## What works (source-verified)

- The class multiplier is applied when a stand is created, on both paths:
  - whole field: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`,
    `soilClassMultiplier = soilClassYieldMultiplier(field.soilClass)` at line
    834, folded into `yieldPotential(...)` at 1051-1059 and persisted on the
    stand at 1146;
  - zones: `src/farmbench/engine/crop-zones.ts#plantZone`, lines 518-528,
    `soilClassYieldMultiplier(validated.zone.soilClass ?? input.soilClass)`
    folded into `yieldPotential(...)` and persisted at line 568.
- The cap is on realised yield, not documentation: a stand's
  `biologicalYieldPerAcre` can never exceed `yieldPotentialPerAcre`
  (`src/farmbench/engine/phenology.ts#advanceCropStand`, lines 818-824), and
  both harvest paths mint from the stand's potential
  (`src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre`, 1189-1220;
  whole-field in `crop-completion-harvest.ts`, around 671-760).
- `lat.md/enterprise-economics.md#Varieties and soil grading` documents the
  class table as a fixed per-class ceiling separate from pH sufficiency, so
  liming cannot lift it.

## Previous finding H1 - resolved

The previous H1 ("zoned harvest bypasses the class yield ceiling",
`harvestZone` passing `soilClassMultiplier: 1`) is resolved. `harvestZone`
(`src/farmbench/engine/crop-zones.ts`, line 1229) no longer takes a class
multiplier at all; the ceiling is applied once at zone planting and carried on
the stand. No literal `soilClassMultiplier: 1` remains in `crop-zones.ts`. This
is a different mechanism than the previous fix suggested, but it closes the
bypass on the default opening zones.

## Gaps for an agent

- **Classless zones still bypass the ceiling (Medium; M1).** The fallback in
  `plantZone` is `input.soilClass`, and both call sites leave it undefined
  (`src/farmbench/engine/crop-zone-commit.ts`, 868-921 / 922-973). Opening
  zones carry the class, but a `define_management_zones` plan without explicit
  per-zone `soilClass` (`src/farmbench/tools/registry/advanced-systems.ts`,
  2673-2694) replaces them with classless zones; `buildFieldZonesFromPlan`
  (`src/farmbench/engine/field-zones.ts`, 382-391) does not default the class.
  A well-meant zone redefinition silently removes the ceiling.
- **No attribution of the class loss (Medium; M2).** `harvestExplainView`
  (`src/farmbench/engine/observe-views.ts`, 2970-2976) returns `undefined`
  whenever `field.cropStand` is absent - which is every zoned field - and even
  when it runs, the class is not part of its grading entry
  (`soilGradingQualityFactor({ soilClass: undefined, ... })`, line 3176).
  The agent sees `soilClassMultiplier` on the field block but no settled loss
  share, and no per-zone explain at all.
- **The persisted `soilCeiling` is dead state (Low; L3).** It is written only
  on the whole-field plant path (`crop-completion.ts`, 1241-1244) and read only
  by invariants (`state/invariants-foundation.ts`, 95-98); no tool, observation
  or settlement reads it, and the zoned path never writes it.
- No test pinning zoned and whole-field settlement equal for one zone was
  added (the previous H1 fix suggestion); the remediation instead added
  `finalStandFraction` parity.

## Fix

1. Pass `soilClass: field.soilClass` in both `plantZone`/`replantZone` call
   sites, and default `soilClass` to the field class in `createFieldZones`.
2. Publish a per-zone `soilGradingSplit` and a per-zone stand/potential read
   (see M2/M4).
3. Either write and publish `soilCeiling` from the zone path or delete it.
