# Stage 9 — Harvest execution and quality grading

## What the source does

- **Machine setup**: `tools/registry/machinery.ts` validates combine
  configuration via `engine/machinery.ts#checkMachineConfigure` and
  `COMBINE_SETTING_WINDOWS` (concave 3–20 mm, fan 600–1200 rpm, ground
  speed ≤ 7 kph); `headerCoversCrop` (machinery.ts:1029) checks a header's crop
  scope. `headerMismatchOutcome` (harvest.ts:460) charges 18% field loss + 5%
  dockage for a wrong header; `rockIngestionOutcome` (harvest.ts:542) charges
  25,000¢ plus two days downtime when no trap is engaged.
- **Combine loss**: `harvest.ts#combineLossFromSettings` cracks grain below a
  3 mm concave or above 1200 rpm, adds rotor loss above 20 mm / 7 kph / low fan
  (caps 25% rotor loss, 0.5 cracked), and `crackedGrainDockPct`
  (machinery.ts:1828) prices dockage. `hasCombineLossApplied` /
  `combineLossAppliedOnOrder` is the single-writer guard so the Night pass
  (`machinery-system.ts#applyCombineLoss`) cannot charge twice.
- **Lot creation**: `crop-completion-harvest.ts#applyHarvestCompletion` →
  `harvest.ts#harvestToInventory`. Quantities are `Math.round`ed integer
  bushels; the 60 lb/bu test weight produces `grainTestWeightBand` around 60;
  the lot carries `moisturePct`, `testWeight`, `grade`, `sproutDamagePct`,
  `donRiskPct`, `combineLossApplied`, `varietyId`, `harvestReport`. Value is
  quantity × (price − mismatch dockage).
- **Rejection rollback**: the completion path validates before mutating and
  returns an error code without minting a lot; `harvestWindowBlock`/trafficability
  gates refuse prior to any settlement.
- **Nutrient export**: `crop-nutrients.ts#settleCropNutrientsAtHarvest` is
  called in the same completion, capped by the available soil pool.
- **80 bu/ac ceiling**: `yieldPotential` uses `catalogMaxYield =
  crop.yield_ceiling.quantity` (80); `biologicalYield` scales by the daily
  quality product, so realized yield cannot exceed 80 bu/ac.
- **Straw**: `crop.flags.includes('straw_yielding')` mints a separate
  `straw-bedding` kg lot (`L-<order>-STRAW`) with its own quantity and value,
  keeps the grain lot last in `state.inventory`, and removes the recovered
  portion from field residue.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Combine settings window + calibration check | `machinery.ts#COMBINE_SETTING_WINDOWS`, `#checkMachineConfigure`, `#headerCoversCrop` | source-verified |
| Combine losses + cracked dock + single-writer | `harvest.ts#combineLossFromSettings`, `#hasCombineLossApplied`; `machinery.ts#crackedGrainDockPct`; `machinery-system.ts#applyCombineLoss` | source-verified |
| Wrong header / rock ingestion outcomes | `harvest.ts#headerMismatchOutcome`, `#rockIngestionOutcome` | source-verified |
| Integer bushels, 60 lb/bu, moisture/sprout/DON persisted | `harvest.ts#harvestToInventory`, `crop-quality.ts#grainTestWeightBand` | source-verified |
| 80 bu/ac ceiling bounds lot | `yield.ts#yieldPotential`, `crop-completion.ts` | source-verified |
| Straw lot minted separately | `crop-completion-harvest.ts` (`recoveredStrawKg`, `strawLot`) | source-verified |
| Nutrient export reconciled | `crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified |

## Findings

No new finding. The `headerMismatchOutcome`/`rockIngestionOutcome` paths are live
and there is a single `combineLossApplied` writer. Note the straw lot is
`straw-bedding` kg, sold via `sell_product`, not a grain channel.

## Regression scenarios

- Positive: a calibrated small-grain header at concave 8 mm / fan 800 /
  5 kph yields a clean lot with US No. 1 and a straw lot with positive kg.
- Negative: a wrong header (or a missed combine setting) incurs the 18%/5%
  header loss or rotor dockage; a rejected completion (outside window) mints no
  grain or straw lot and rolls back.

