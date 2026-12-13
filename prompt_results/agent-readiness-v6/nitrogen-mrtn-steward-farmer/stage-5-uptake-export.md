# Stage 5 - Uptake and export

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. Evidence class: source-verified.

## Beta-shaped demand

- `cropUptakeShapes` (`src/farmbench/engine/nutrient-demand.ts:...)` returns
  per-crop, per-nutrient `(alpha,beta)` pairs (corn, soybean, alfalfa and others
  at `nutrient-demand.ts:46-120`).
- `cumulativeBetaUptake` (`nutrient-demand.ts:640-...)` is the normalized beta
  CDF; `nutrientDemandForGddInterval` (`:653-680`) distributes total seasonal
  demand across the elapsed GDD interval; `betaUptakePeak` (`:682-685`) is the
  peak relative thermal time.
- Live callers: `applyCropNutrientUptake`
  (`src/farmbench/engine/crop-nutrients.ts:192-...)` from the agronomy system
  (`src/farmbench/engine/agronomy.ts:1405`), and the spatial kernel
  (`src/farmbench/engine/spatial-nutrients-spray-health.ts:323`). The agronomy
  system is installed by `createAgronomySystem` (`agronomy.ts:1227`) from
  `src/farmbench/engine/systems.ts:187`.

## Uptake

`applyCropNutrientUptake` (`crop-nutrients.ts:192-330`):

- Potential demand per nutrient from `cropPotentialNutrientUptakeKgHa` scaled by
  realized yield (`:201-230`).
- Legume fixation via `cropNitrogenFixationFraction`
  (`nutrient-demand.ts:522-551`), suppressed by soil N.
- Uptake capped by the actual soil pool (`:252-256`).
- Liebig sufficiency, N stress clamp owned by `nitrogenStressFactor`
  (`src/farmbench/engine/yield.ts:102-109`), burn factors
  (`crop-nutrients.ts:270-300`), fruit-set factor (`:305-335`).
- Soil debit through `applyNutrientFlux` (`soil.ts:747-788`), which splits
  removal across nitrate/ammonium.

## Harvest settlement

`settleCropNutrientsAtHarvest` (`crop-nutrients.ts:331-413`):

- Removal profile `cropNutrientRemovalKgHa`
  (`nutrient-demand.ts:480-519`); an unknown profile throws rather than
  exporting zero.
- Alfalfa fixation discount (`crop-nutrients.ts:349-353`).
- Export is capped by the available soil pool (`:365-405`); residues return to
  organic-N/P/K pools (`:397-410`).
- Live callers: grain harvest completion (`crop-completion-harvest.ts:610-616`),
  flower/perennial cuts (`crop-completion.ts:1506-1512`), zoned harvest
  (`crop-zone-commit.ts:624-630`).

## Harvest tool

- `harvest_field` (`src/farmbench/tools/registry/field-work.ts:645-696`),
  phase `*`; handler `createHarvestWorkOrder`.
- Completion path `applyCropWorkOrderCompletion`
  (`src/farmbench/engine/crop-completion.ts`) with harvest helpers in
  `crop-completion-harvest.ts`; inventory created via `harvestToInventory`
  (`crop-completion.ts` import list, `harvest.ts`).

## Legume credit at harvest

`crop-completion-harvest.ts:618-640` banks the soybean legume N credit once
(consecutive soybean excluded, stand cleared by completion). The catalog value
`nitrogen_credit_lb_ac` wins over `legumeNCreditForCrop`
(`src/farmbench/engine/crop-zones.ts:1547-1549`, table `:191-196`).

Verified defect:

- **N29-R7 (Low):** the table includes `dry_bean: 15` and
  `legumeNitrogenCreditLbAc` supports `dry_bean`
  (`nutrient-recommendations.ts:261-270`), but harvest banks only `soybean`
  (`crop-completion-harvest.ts:623`, `crop-zone-commit.ts:633`) and the MRTN
  band rejects `dry_bean` (`nutrient-recommendations.ts:147-155`), so the
  dry-bean credit is unreachable in both directions.

## Quality/protein linkage

`barleyProteinPctFromNitrogen` and `nitrogenFruitSetFactor`
(`crop-nutrients.ts:80-186`) feed persisted `cropQuality` from agronomy
(`agronomy.ts:1975-2010`). The same persisted nutrient truth reaches
observations via `observe-views.ts:3311-3317`. Malting protein bands are not
part of this persona's loop beyond the quality read.

## Stage verdict

**Fully functional for uptake and export (source-verified)**, with one
unreachable legume branch. Demand is GDD-distributed, uptake is pool-capped,
harvest export is pool-capped and mass-conserving, and the persisted uptake
reaches both observations and settlement.
