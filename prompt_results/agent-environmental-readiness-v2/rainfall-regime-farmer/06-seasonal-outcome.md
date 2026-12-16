# Stage 6 - Seasonal outcome

## What works (source-verified)

- Yield folds the realized water regime: stage Ky ET deficit
  (`src/farmbench/engine/yield.ts#etDeficitYieldFactor`), lodging from wind and
  rain (`#lodgingStressFactor`), waterlogging (`#waterloggingStressFactor`),
  plus the daily quality product
  (`src/farmbench/engine/phenology.ts#dailyQualityProduct`).
- Harvest settlement derives biological yield from
  `yieldPotentialPerAcre x cumulativeQuality` and grades/moistens the lot
  (`src/farmbench/engine/harvest.ts#harvestGrade`, `#drydownMoisture`), so a wet
  fall is priced through moisture discounts rather than only lower yield.
- Marketing settlement reads the same lots (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`).

## Gaps for an agent

- Moisture-driven harvest loss (`src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`)
  and drying costs are real but not attributed to the rainfall regime in the
  observation; the season recap does not explain "this was a wet year".
- The committed reference year is all-unprofitable on its seeds
  (`docs/reference/scripted-year-baseline.json`, `lat.md/validity-evidence.md#Baselines`),
  so the seasonal outcome in the reference is driven by more than rainfall; no
  committed artifact isolates the rain regime's contribution (committed-artifact).

## Verdict

**Functional**: realized water really reaches yield and lot settlement.
Attribution of the regime's contribution is the missing piece.
