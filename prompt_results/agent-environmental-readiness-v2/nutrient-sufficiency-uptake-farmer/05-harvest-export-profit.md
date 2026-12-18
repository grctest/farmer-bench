# Stage 5 - Harvest export and profit

Re-audit, static only. No runtime probe was run.

## What works (source-verified)

- `settleCropNutrientsAtHarvest` exports the net crop removal minus recorded
  uptake, caps the extra export at the actual mineral pool, debits it through
  `applyNutrientFlux`, and returns the unconsumed remainder to
  `activeOrganicNitrogenKgHa` and the P/K pools (crop-nutrients.ts:328-409).
  It is called by whole-field harvest (crop-completion-harvest.ts:830-836),
  flower harvest (crop-completion.ts:1572-1581) and zoned harvest
  (crop-zone-commit.ts:633-639).
- Whole-field harvest folds closed grid `q_day` into the stand's
  `cumulativeQuality` before settling the lot (crop-completion-harvest.ts:
  655-674), so nutrient, water and thermal grid quality reach realized yield on
  that path.
- Applied fertilizer is a real cash cost: purchase capitalizes to inventory
  (input-market.ts:921-931, 1078-1089) and whole-field completion expenses it
  (crop-operations.ts:592-611). Soil nutrient status is a signed NAV bucket
  (`environmentalQualityBreakdown`, scoring.ts:405-410, 569-627).
- The committed reference year is unprofitable on all three seeds
  (docs/reference/scripted-year-baseline.json: profitCents -23.0M, -27.5M,
  -16.6M) **committed-artifact**, not a runtime probe of this audit.

## Gaps for an agent

- **Zoned lots never receive grid quality.** `settleZonedHarvest` mints from
  `stand.cumulativeQuality` only (crop-zone-commit.ts:307-685;
  crop-zones.ts:1189-1220); `gridQualityFactorFor` is not called anywhere in
  the zone commit path (grep). C1.
- **Zoned harvest exports against zero uptake.** Zone stands never accumulate
  `soilNutrientUptakeKgHa` (only crop-completion.ts:1917-1925 does), so the
  settlement debits the full removal from `zoneSoils` after the raster already
  paid uptake - two books, double depletion (H1).
- **Zoned fertilizer expense is never posted** (H2) and **zoned lime is free**
  (H3), so the profit calculus is wrong in both directions.
- **NAV prices only `field.soil`** (scoring.ts:579-627). On a zoned field even
  an unscoped fertilize order commits per zone (scheduler/index.ts:2644-2677),
  writing `zoneSoils`; `field.soil` is never touched, so zoned nutrient
  investments do not move the soil-quality bucket at all.
- With C1 in force, marginal N cannot buy marginal yield on the default path:
  fertilizer is a cost with no harvest return, which inverts the persona's
  intended edge.

## Assessment of the edge

The export and ledger mechanics are real and pool-capped, but the
nutrient-to-yield-to-profit loop closes only on the unzoned scalar path. In the
scored zoned mode the agent pays for nutrients, marks them into a transient NAV
value, and harvests a lot that was never priced by sufficiency - so the
"physiology-aware farm" edge is not monetizable until C1, H1-H3 are fixed.
